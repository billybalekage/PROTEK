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
  });
  res.json({ data });
});

const verifyRegistration = asyncHandler(async (req, res) => {
  const data = await passkeyService.verifyRegistration({
    userId: req.auth.userId,
    sessionId: req.auth.sessionId,
    ...req.body,
  });
  res.status(201).json({ data });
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
  verifyRegistration,
  authenticationOptions,
  verifyAuthentication,
};
