"use strict";

const { runInTransaction } = require("../../../shared/infra/prisma");
const logger = require("../../../config/logger");
const auditService = require("../../../shared/audit/audit.service");
const ValidationError = require("../../../shared/errors/validator.error");
const {
  InvalidCredentialsError,
  AccountLockedError,
  CaptchaRequiredError,
  EmailNotVerifiedError,
  AccountSuspendedError,
  EmailAlreadyUsedError,
  OtpInvalidError,
  AuthChallengeInvalidError,
} = require("../../../shared/errors/auth.error");
const userRepository = require("../repositories/user.repository");
const workspaceRepository = require("../../workspaces/repositories/workspace.repository");
const sessionRepository = require("../repositories/session.repository");
const authChallengeRepository = require("../repositories/authChallenge.repository");
const otpService = require("./otp.service");
const lockoutService = require("./lockout.service");
const tokenService = require("./token.service");
const authMailer = require("./authMailer.service");
const accountService = require("./account.service");
const captcha = require("../providers/captcha.provider");
const googleProvider = require("../providers/google.provider");
const {
  hashPassword,
  verifyPassword,
  sha256,
  generateOpaqueToken,
} = require("../providers/hash.provider");
const { evaluatePassword } = require("../policies/password.policy");

const PURPOSE = Object.freeze({
  VERIFY: "EMAIL_VERIFICATION",
  RESET: "PASSWORD_RESET",
  LOGIN_2FA: "LOGIN_2FA",
  TWO_FACTOR_ENROLLMENT: "TWO_FACTOR_ENROLLMENT",
  TWO_FACTOR_DISABLE: "TWO_FACTOR_DISABLE",
});
const MFA_CHALLENGE_TTL_MS = 5 * 60 * 1000;

const audit = auditService.record;

const toPublicUser = (user) => ({
  id: user.id,
  email: user.email,
  fullName: user.fullName,
  phone: user.phone,
  accountType: user.accountType,
  status: user.status,
  emailVerifiedAt: user.emailVerifiedAt,
  twoFactorEnabled: user.twoFactorEnabled,
});

const sendVerificationCode = async (user, now) => {
  const result = await otpService.issue({
    userId: user.id,
    purpose: PURPOSE.VERIFY,
    now,
  });
  if (result.issued) await authMailer.sendEmailVerification(user, result);
  return result.issued;
};

const sendTwoFactorCode = async (user, purpose, otp, options, now) => {
  try {
    await authMailer.sendTwoFactorCode(user, { ...otp, ...options });
  } catch (error) {
    await otpService.invalidateActive(user.id, purpose, now);
    throw error;
  }
};

const createSessionLogin = async (
  user,
  { ipAddress, userAgent, now = new Date() } = {},
) => {
  if (user.failedLoginCount > 0 || user.lockoutLevel > 0 || user.lockedUntil) {
    await lockoutService.clearOnSuccess(user.id);
  }

  const footprint = await sessionRepository.deviceFootprint(user.id, userAgent);
  const tokens = await tokenService.startSession({
    user,
    device: { userAgent, ipAddress },
    now,
  });
  await audit({
    action: "LOGIN_SUCCESS",
    userId: user.id,
    ipAddress,
    details: { sessionId: tokens.sessionId },
  });

  if (footprint.total > 0 && footprint.matching === 0) {
    authMailer.sendNewDeviceLogin(user, { userAgent, ipAddress, at: now });
  }

  return { user: toPublicUser(user), tokens };
};

const startTwoFactorLogin = async (user, now) => {
  const otp = await otpService.issue({
    userId: user.id,
    purpose: PURPOSE.LOGIN_2FA,
    now,
  });
  const mfaToken = generateOpaqueToken(32);
  await authChallengeRepository.deleteExpired(now);
  let challenge;
  try {
    challenge = await authChallengeRepository.create({
      token: mfaToken,
      purpose: PURPOSE.LOGIN_2FA,
      userId: user.id,
      expiresAt: new Date(now.getTime() + MFA_CHALLENGE_TTL_MS),
    });
  } catch (error) {
    if (otp.issued) {
      await otpService.invalidateActive(user.id, PURPOSE.LOGIN_2FA, now);
    }
    throw error;
  }
  if (otp.issued) {
    try {
      await sendTwoFactorCode(user, PURPOSE.LOGIN_2FA, otp, {}, now);
    } catch (error) {
      await authChallengeRepository.consume(
        challenge.id,
        PURPOSE.LOGIN_2FA,
        now,
      );
      throw error;
    }
  }
  return { status: "MFA_REQUIRED", mfaToken };
};

const completeAuthenticatedLogin = async (
  user,
  { ipAddress, userAgent, now = new Date() } = {},
) => {
  if (!user) throw new InvalidCredentialsError();
  if (user.status === "PENDING_VERIFICATION") {
    throw new EmailNotVerifiedError();
  }
  if (user.status !== "ACTIVE") throw new AccountSuspendedError();
  if (user.twoFactorEnabled) return startTwoFactorLogin(user, now);
  return createSessionLogin(user, { ipAddress, userAgent, now });
};

const signup = async (
  { fullName, email, phone, password, accountType },
  { ipAddress, now = new Date() } = {},
) => {
  const violations = evaluatePassword(password, { email, fullName });
  if (violations.length > 0) {
    throw new ValidationError(
      violations.map(({ message }) => ({ field: "password", message })),
    );
  }

  const passwordHash = await hashPassword(password);
  let created = null;
  try {
    created = await runInTransaction(async (tx) => {
      const user = await userRepository.create(
        {
          fullName,
          email,
          phone,
          passwordHash,
          accountType,
        },
        tx,
      );
      const workspace = await workspaceRepository.createWorkspace(
        {
          name: `Espace personnel de ${fullName.trim()}`,
          type: "PERSONAL",
          status: "ACTIVE",
          createdAt: now,
        },
        tx,
      );
      await workspaceRepository.createMembership(
        {
          userId: user.id,
          workspaceId: workspace.id,
          role: "OWNER",
          joinedAt: now,
        },
        tx,
      );
      await workspaceRepository.createSubscription(
        {
          workspaceId: workspace.id,
          planCode: "FREE_PERSONAL",
          expectedWorkspaceType: "PERSONAL",
          status: "ACTIVE",
          seatCount: 1,
          now,
        },
        tx,
      );
      return user;
    });
  } catch (err) {
    if (!(err instanceof EmailAlreadyUsedError)) throw err;
  }

  if (created) {
    await audit({ action: "SIGNUP", userId: created.id, ipAddress });
    await sendVerificationCode(created, now);
  } else {
    const existing = await userRepository.findPublicByEmail(email);
    if (existing?.status === "PENDING_VERIFICATION") {
      await sendVerificationCode(existing, now);
    } else if (existing) {
      authMailer.sendAccountAlreadyExists(existing);
    }
  }

  return { status: "VERIFICATION_PENDING" };
};

const verifyEmail = async (
  { email, code },
  { ipAddress, now = new Date() } = {},
) => {
  const user = await userRepository.findAuthByEmail(email);
  if (!user || user.status !== "PENDING_VERIFICATION") {
    throw new OtpInvalidError();
  }
  const otp = await otpService.verifyCode({
    userId: user.id,
    purpose: PURPOSE.VERIFY,
    code,
    now,
  });

  await runInTransaction(async (tx) => {
    await otpService.consumeCode(otp.id, now, tx);
    const verified = await userRepository.markEmailVerified(user.id, now, tx);
    if (!verified) throw new OtpInvalidError();
  });

  await audit({ action: "EMAIL_VERIFIED", userId: user.id, ipAddress });
  return { status: "VERIFIED" };
};

const resendVerification = async ({ email }, { now = new Date() } = {}) => {
  const user = await userRepository.findPublicByEmail(email);
  if (user?.status === "PENDING_VERIFICATION") {
    await sendVerificationCode(user, now);
  }
  return { status: "IF_ELIGIBLE_CODE_SENT" };
};

const login = async (
  { email, password, captchaToken },
  { ipAddress, userAgent, now = new Date() } = {},
) => {
  const user = await userRepository.findAuthByEmail(email);

  if (!user) {
    await verifyPassword(password, null);
    await audit({
      action: "LOGIN_FAILED",
      ipAddress,
      details: { reason: "UNKNOWN_EMAIL" },
    });
    throw new InvalidCredentialsError();
  }

  lockoutService.assertNotLocked(user, now);
  if (lockoutService.isCaptchaRequired(user, now)) {
    const verified = await captcha.verify(captchaToken, ipAddress);
    if (!verified) throw new CaptchaRequiredError();
  }

  const validPassword = await verifyPassword(password, user.passwordHash);
  if (!validPassword) {
    const failure = await lockoutService.recordFailure(user, {
      ipAddress,
      now,
    });
    await audit({
      action: "LOGIN_FAILED",
      userId: user.id,
      ipAddress,
      details: { reason: "BAD_PASSWORD" },
    });
    if (failure.locked) throw new AccountLockedError(failure.lockedUntil);
    throw new InvalidCredentialsError({
      captchaRequired: failure.captchaRequired,
    });
  }

  if (user.status === "PENDING_VERIFICATION") {
    await sendVerificationCode(user, now);
    throw new EmailNotVerifiedError();
  }
  if (user.status !== "ACTIVE") throw new AccountSuspendedError();

  if (user.twoFactorEnabled) return startTwoFactorLogin(user, now);
  return createSessionLogin(user, { ipAddress, userAgent, now });
};

const verifyLoginTwoFactor = async (
  { mfaToken, code },
  { ipAddress, userAgent, now = new Date() } = {},
) => {
  const challenge = await authChallengeRepository.findActive(
    mfaToken,
    PURPOSE.LOGIN_2FA,
    now,
  );
  if (!challenge?.userId) throw new AuthChallengeInvalidError();

  const user = await userRepository.findAuthById(challenge.userId);
  if (!user || user.status !== "ACTIVE" || !user.twoFactorEnabled) {
    throw new AuthChallengeInvalidError();
  }

  const otp = await otpService.verifyCode({
    userId: user.id,
    purpose: PURPOSE.LOGIN_2FA,
    code,
    now,
  });
  await runInTransaction(async (tx) => {
    await otpService.consumeCode(otp.id, now, tx);
    const consumed = await authChallengeRepository.consume(
      challenge.id,
      PURPOSE.LOGIN_2FA,
      now,
      tx,
    );
    if (!consumed) throw new AuthChallengeInvalidError();
  });

  return createSessionLogin(user, { ipAddress, userAgent, now });
};

const resendLoginTwoFactorCode = async ({ mfaToken }, { now = new Date() } = {}) => {
  const challenge = await authChallengeRepository.findActive(
    mfaToken,
    PURPOSE.LOGIN_2FA,
    now,
  );
  if (!challenge?.userId) throw new AuthChallengeInvalidError();

  const user = await userRepository.findAuthById(challenge.userId);
  if (!user || user.status !== "ACTIVE" || !user.twoFactorEnabled) {
    throw new AuthChallengeInvalidError();
  }
  const otp = await otpService.issue({
    userId: user.id,
    purpose: PURPOSE.LOGIN_2FA,
    now,
  });
  if (otp.issued) {
    await sendTwoFactorCode(user, PURPOSE.LOGIN_2FA, otp, {}, now);
  }
  return { status: "IF_ELIGIBLE_CODE_SENT" };
};

const enableTwoFactor = async (
  { userId, currentPassword },
  { ipAddress, now = new Date() } = {},
) => {
  const user = await userRepository.findAuthById(userId);
  if (!user || user.status !== "ACTIVE") throw new AccountSuspendedError();
  await accountService.assertCurrentPassword(user, currentPassword, {
    ipAddress,
    now,
  });
  if (user.twoFactorEnabled) {
    throw new ValidationError([
      { field: "currentPassword", message: "La 2FA est déjà activée." },
    ]);
  }

  const otp = await otpService.issue({
    userId,
    purpose: PURPOSE.TWO_FACTOR_ENROLLMENT,
    now,
  });
  if (otp.issued) {
    await sendTwoFactorCode(
      user,
      PURPOSE.TWO_FACTOR_ENROLLMENT,
      otp,
      { enrollment: true },
      now,
    );
  }
  await audit({ action: "TWO_FACTOR_ENROLLMENT_REQUESTED", userId, ipAddress });
  return { status: "IF_ELIGIBLE_CODE_SENT" };
};

const requestTwoFactorDisable = async (
  { userId, currentPassword },
  { ipAddress, now = new Date() } = {},
) => {
  const user = await userRepository.findAuthById(userId);
  if (!user || user.status !== "ACTIVE" || !user.twoFactorEnabled) {
    throw new AuthChallengeInvalidError();
  }
  await accountService.assertCurrentPassword(user, currentPassword, {
    ipAddress,
    now,
  });
  const otp = await otpService.issue({
    userId,
    purpose: PURPOSE.TWO_FACTOR_DISABLE,
    now,
  });
  if (otp.issued) {
    await sendTwoFactorCode(
      user,
      PURPOSE.TWO_FACTOR_DISABLE,
      otp,
      { disabling: true },
      now,
    );
  }
  await audit({ action: "TWO_FACTOR_DISABLE_REQUESTED", userId, ipAddress });
  return { status: "IF_ELIGIBLE_CODE_SENT" };
};

const verifyTwoFactorEnrollment = async (
  { userId, code },
  { ipAddress, now = new Date() } = {},
) => {
  const user = await userRepository.findAuthById(userId);
  if (!user || user.status !== "ACTIVE" || user.twoFactorEnabled) {
    throw new AuthChallengeInvalidError();
  }
  const otp = await otpService.verifyCode({
    userId,
    purpose: PURPOSE.TWO_FACTOR_ENROLLMENT,
    code,
    now,
  });

  await runInTransaction(async (tx) => {
    await otpService.consumeCode(otp.id, now, tx);
    const updated = await userRepository.setTwoFactorEnabled(userId, true, tx);
    if (updated.count !== 1) throw new AuthChallengeInvalidError();
  });
  await audit({ action: "TWO_FACTOR_ENABLED", userId, ipAddress });
  return { status: "TWO_FACTOR_ENABLED" };
};

const disableTwoFactor = async (
  { userId, sessionId, code },
  { ipAddress, now = new Date() } = {},
) => {
  const user = await userRepository.findAuthById(userId);
  if (!user || user.status !== "ACTIVE" || !user.twoFactorEnabled) {
    throw new AuthChallengeInvalidError();
  }
  const otp = await otpService.verifyCode({
    userId,
    purpose: PURPOSE.TWO_FACTOR_DISABLE,
    code,
    now,
  });

  await runInTransaction(async (tx) => {
    await otpService.consumeCode(otp.id, now, tx);
    const updated = await userRepository.setTwoFactorEnabled(userId, false, tx);
    if (updated.count !== 1) throw new AuthChallengeInvalidError();
    await authChallengeRepository.consumeForUser(
      userId,
      PURPOSE.LOGIN_2FA,
      now,
      tx,
    );
    await tokenService.revokeAllSessions(
      userId,
      { exceptSessionId: sessionId, now },
      tx,
    );
  });
  await audit({ action: "TWO_FACTOR_DISABLED", userId, ipAddress });
  authMailer.sendTwoFactorDisabled(user);
  return { status: "TWO_FACTOR_DISABLED" };
};

const loginWithGoogle = async (
  { idToken },
  { ipAddress, userAgent, now = new Date() } = {},
) => {
  const identity = await googleProvider.verifyIdToken(idToken);
  let user = await userRepository.findAuthByGoogleId(identity.googleId);

  if (!user) {
    user = await userRepository.findAuthByEmail(identity.email);
    if (
      !user ||
      user.email.toLowerCase() !== identity.email.toLowerCase() ||
      !user.emailVerifiedAt ||
      (user.googleId && user.googleId !== identity.googleId)
    ) {
      throw new InvalidCredentialsError();
    }
    try {
      user = await userRepository.linkGoogleId(user.id, identity.googleId);
    } catch (error) {
      if (error.code === "P2002") throw new InvalidCredentialsError();
      throw error;
    }
    await audit({
      action: "GOOGLE_ACCOUNT_LINKED",
      userId: user.id,
      ipAddress,
    });
  }

  return completeAuthenticatedLogin(user, { ipAddress, userAgent, now });
};

const forgotPassword = async (
  { email },
  { ipAddress, now = new Date() } = {},
) => {
  const user = await userRepository.findPublicByEmail(email);
  if (user?.status === "PENDING_VERIFICATION") {
    await sendVerificationCode(user, now);
    return { status: "VERIFICATION_PENDING" };
  }
  if (user?.status === "ACTIVE") {
    const result = await otpService.issue({
      userId: user.id,
      purpose: PURPOSE.RESET,
      now,
    });
    if (result.issued) {
      authMailer.sendPasswordReset(user, result);
      await audit({
        action: "PASSWORD_RESET_REQUESTED",
        userId: user.id,
        ipAddress,
      });
    }
  }
  return { status: "IF_ACCOUNT_EXISTS_CODE_SENT" };
};

const resetPassword = async (
  { email, code, newPassword },
  { ipAddress, now = new Date() } = {},
) => {
  const user = await userRepository.findAuthByEmail(email);
  if (!user || user.status !== "ACTIVE") throw new OtpInvalidError();

  const violations = evaluatePassword(newPassword, {
    email: user.email,
    fullName: user.fullName,
  });
  if (violations.length > 0) {
    throw new ValidationError(
      violations.map(({ message }) => ({ field: "newPassword", message })),
    );
  }

  const otp = await otpService.verifyCode({
    userId: user.id,
    purpose: PURPOSE.RESET,
    code,
    now,
  });
  const passwordHash = await hashPassword(newPassword);

  await runInTransaction(async (tx) => {
    await otpService.consumeCode(otp.id, now, tx);
    await otpService.invalidateActive(user.id, "EMAIL_CHANGE", now, tx);
    await authChallengeRepository.consumeForUser(
      user.id,
      PURPOSE.LOGIN_2FA,
      now,
      tx,
    );
    await userRepository.updatePasswordHash(user.id, passwordHash, tx);
    await tokenService.revokeAllSessions(user.id, { now }, tx);
    await userRepository.clearLoginFailures(user.id, tx);
  });

  await audit({
    action: "PASSWORD_RESET_COMPLETED",
    userId: user.id,
    ipAddress,
  });
  authMailer.sendPasswordChanged(user);
  return { status: "PASSWORD_UPDATED" };
};

module.exports = {
  signup,
  verifyEmail,
  resendVerification,
  login,
  verifyLoginTwoFactor,
  resendLoginTwoFactorCode,
  enableTwoFactor,
  requestTwoFactorDisable,
  verifyTwoFactorEnrollment,
  disableTwoFactor,
  loginWithGoogle,
  completeAuthenticatedLogin,
  forgotPassword,
  resetPassword,
};
