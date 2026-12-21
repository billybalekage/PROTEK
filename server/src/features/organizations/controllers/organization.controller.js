"use strict";

const asyncHandler = require("../../../shared/utils/asyncHandler");
const organizationService = require("../services/organization.service");

const create = asyncHandler(async (req, res) => {
  const data = await organizationService.create(
    { userId: req.auth.userId, ...req.body },
    { ipAddress: req.ip },
  );
  res.status(201).json({ data });
});

module.exports = { create };
