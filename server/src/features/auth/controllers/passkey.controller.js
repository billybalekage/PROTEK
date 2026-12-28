"use strict";

const asyncHandler = require("../../../shared/utils/asyncHandler");
const passkeyService = require("../services/passkey.service");
const transport = require("./transport");

const sendLoginResult = (req, res, result) => {
  if (result.mfaToken) return res.status(202).json({ data: result });
  return transport.sendTokens(req, res, result);
};

const registrationOptions = asyncHandler(async (req, res) => {
  const data = await passkeyService.registrationOptions({
    userId: req.auth.userId,
    sessionId: req.auth.sessionId,
    currentPassword: req.body.currentPassword,
  }, transport.requestContext(req));
  res.json({ data });
});

const list = asyncHandler(async (req, res) => {
  const data = await passkeyService.list(req.auth.userId);
  res.json({ data });
});

const remove = asyncHandler(async (req, res) => {
  const data = await passkeyService.remove(
    { userId: req.auth.userId, passkeyId: req.params.id },
    transport.requestContext(req),
  );
  res.json({ data, message: "Clé d’accès supprimée." });
});

const verifyRegistration = asyncHandler(async (req, res) => {
  const data = await passkeyService.verifyRegistration({
    userId: req.auth.userId,
    sessionId: req.auth.sessionId,
    ...req.body,
  });
  res.status(201).json({
    data,
    message: "Clé d’accès ajoutée à votre compte.",
  });
});

const authenticationOptions = asyncHandler(async (_req, res) => {
  const data = await passkeyService.authenticationOptions();
  res.json({ data });
});

const verifyAuthentication = asyncHandler(async (req, res) => {
  const result = await passkeyService.verifyAuthentication(
    req.body,
    transport.requestContext(req),
  );
  sendLoginResult(req, res, result);
});

module.exports = {
  registrationOptions,
  list,
  remove,
  verifyRegistration,
  authenticationOptions,
  verifyAuthentication,
};
