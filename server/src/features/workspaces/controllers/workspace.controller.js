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

const listPlans = asyncHandler(async (req, res) => {
  const data = await workspaceService.listPlans({
    activeWorkspace: req.workspace,
  });
  res.set("Cache-Control", "no-store").json({ data });
});

const selectPlan = asyncHandler(async (req, res) => {
  const data = await workspaceService.selectPlan(
    {
      userId: req.auth.userId,
      activeWorkspace: req.workspace,
      planCode: req.body.planCode,
    },
    { ipAddress: req.ip },
  );
  res.set("Cache-Control", "no-store").json({ data });
});

module.exports = { currentEntitlements, listPlans, selectPlan };
