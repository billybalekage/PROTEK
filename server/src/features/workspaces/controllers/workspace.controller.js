"use strict";

const asyncHandler = require("../../../shared/utils/asyncHandler");
const workspaceService = require("../services/workspace.service");

const currentEntitlements = asyncHandler(async (req, res) => {
  const data = await workspaceService.getCurrentContext({
    userId: req.auth.userId,
    activeWorkspace: req.workspace,
  });
  res.set("Cache-Control", "no-store").json({ data });
});

module.exports = { currentEntitlements };
