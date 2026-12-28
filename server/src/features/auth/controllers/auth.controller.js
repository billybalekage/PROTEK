"use strict";

const asyncHandler = require("../../../shared/utils/asyncHandler");
const AppError = require("../../../shared/errors/AppError");
const authService = require("../services/auth.service");
const tokenService = require("../services/token.service");
const transport = require("./transport");

const sendLoginResult = (req, res, result) => {
  if (result.mfaToken) {
    return res.status(202).json({ data: result });
  }
  return transport.sendTokens(req, res, result);
};

const signup = asyncHandler(async (req, res) => {
  const data = await authService.signup(
    req.body,
    transport.requestContext(req),
  );
  res.status(202).json({
    data,
    message:
      "Si cette adresse peut être utilisée, un code de vérification a été envoyé.",
  });
});

const verifyEmail = asyncHandler(async (req, res) => {
  const data = await authService.verifyEmail(
    req.body,
    transport.requestContext(req),
  );
  res.json({
    data,
    message: "Adresse e-mail vérifiée. Vous pouvez vous connecter.",
  });
});

const resendCode = asyncHandler(async (req, res) => {
  const { email, purpose } = req.body;
  const data =
    purpose === "PASSWORD_RESET"
      ? await authService.forgotPassword(
          { email },
          transport.requestContext(req),
        )
      : await authService.resendVerification({ email });
  res.json({
    data,
    message:
      purpose === "PASSWORD_RESET"
        ? "Si cette adresse est associée à un compte, un code de réinitialisation a été envoyé."
        : "Si cette adresse peut être utilisée, un code de vérification a été envoyé.",
  });
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.login(
    req.body,
    transport.requestContext(req),
  );
  sendLoginResult(req, res, result);
});

const loginWithGoogle = asyncHandler(async (req, res) => {
  const result = await authService.loginWithGoogle(
    req.body,
    transport.requestContext(req),
  );
  sendLoginResult(req, res, result);
});

const verifyTwoFactor = asyncHandler(async (req, res) => {
  const result = await authService.verifyLoginTwoFactor(
    req.body,
    transport.requestContext(req),
  );
  transport.sendTokens(req, res, result);
});

const resendTwoFactor = asyncHandler(async (req, res) => {
  const data = await authService.resendLoginTwoFactorCode(req.body);
  res.json({
    data,
    message: "Un nouveau code de vérification a été envoyé.",
  });
});

const refresh = asyncHandler(async (req, res) => {
  let tokens;
  try {
    tokens = await tokenService.rotateRefreshToken(
      transport.readRefreshToken(req),
      { ipAddress: req.ip },
    );
  } catch (err) {
    if (
      transport.usesCookie(req) &&
      err instanceof AppError &&
      err.statusCode === 401
    ) {
      transport.clearRefreshCookie(res);
    }
    throw err;
  }
  transport.sendTokens(req, res, { tokens });
});

const logout = asyncHandler(async (req, res) => {
  await tokenService.logout({
    refreshToken: transport.readRefreshToken(req),
    access: req.auth || undefined,
  });
  if (transport.usesCookie(req)) transport.clearRefreshCookie(res);
  res.status(204).end();
});

const forgotPassword = asyncHandler(async (req, res) => {
  const data = await authService.forgotPassword(
    req.body,
    transport.requestContext(req),
  );
  res.json({
    data,
    message:
      "Si cette adresse est associée à un compte, un code de réinitialisation a été envoyé.",
  });
});

const resetPassword = asyncHandler(async (req, res) => {
  const data = await authService.resetPassword(
    req.body,
    transport.requestContext(req),
  );
  res.json({
    data,
    message: "Mot de passe modifié. Vous pouvez vous connecter.",
  });
});

module.exports = {
  signup,
  verifyEmail,
  resendCode,
  login,
  loginWithGoogle,
  verifyTwoFactor,
  resendTwoFactor,
  refresh,
  logout,
  forgotPassword,
  resetPassword,
};
