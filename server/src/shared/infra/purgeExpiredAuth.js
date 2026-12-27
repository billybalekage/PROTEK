"use strict";

const { runInTransaction } = require("./prisma");
const sessionRepository = require("../../features/auth/repositories/session.repository");
const refreshTokenRepository = require("../../features/auth/repositories/refreshToken.repository");
const otpRepository = require("../../features/auth/repositories/otp.repository");
const authChallengeRepository = require("../../features/auth/repositories/authChallenge.repository");
const revokedTokenRepository = require("../../features/auth/repositories/revokedToken.repository");

const purgeExpiredAuth = async (now = new Date()) =>
  runInTransaction(async (tx) => {
    const sessions = await sessionRepository.deleteRevokedBefore(now, tx);
    const refreshTokens = await refreshTokenRepository.deleteExpired(now, tx);
    const otpCodes = await otpRepository.deleteExpired(now, tx);
    const challenges = await authChallengeRepository.deleteExpired(now, tx);
    const revokedTokens = await revokedTokenRepository.deleteExpired(now, tx);
    return {
      sessions: sessions.count,
      refreshTokens: refreshTokens.count,
      otpCodes: otpCodes.count,
      challenges: challenges.count,
      revokedTokens: revokedTokens.count,
    };
  });

module.exports = { purgeExpiredAuth };
