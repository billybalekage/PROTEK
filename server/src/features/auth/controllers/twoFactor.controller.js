"use strict";

const asyncHandler = require("../../../shared/utils/asyncHandler");
const authService = require("../services/auth.service");
const { requestContext } = require("./transport");

const enable = asyncHandler(async (req, res) => {
  const data = await authService.enableTwoFactor(
    { userId: req.auth.userId, ...req.body },
    requestContext(req),
  );
  res.json({ data });
});

const verifyEnrollment = asyncHandler(async (req, res) => {
  const data = await authService.verifyTwoFactorEnrollment(
    { userId: req.auth.userId, ...req.body },
    requestContext(req),
  );
  res.json({ data });
});

const requestDisable = asyncHandler(async (req, res) => {
  const data = await authService.requestTwoFactorDisable(
    { userId: req.auth.userId, ...req.body },
    requestContext(req),
  );
  res.json({ data });
});

const disable = asyncHandler(async (req, res) => {
  const data = await authService.disableTwoFactor(
    {
      userId: req.auth.userId,
      sessionId: req.auth.sessionId,
      ...req.body,
    },
    requestContext(req),
  );
  res.json({ data });
});

module.exports = { enable, verifyEnrollment, requestDisable, disable };
