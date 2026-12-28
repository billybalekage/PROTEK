"use strict";

const workspaceRepository = require("../repositories/workspace.repository");
const entitlementsService = require("./entitlements.service");

const getCurrentContext = async ({ userId, activeWorkspace }) => {
  const [memberships, entitlementData] = await Promise.all([
    workspaceRepository.listActiveMembershipsByUser(userId),
    entitlementsService.getWorkspaceEntitlements(activeWorkspace.id),
  ]);
  return {
    workspaces: memberships.map(({ role, workspace }) => ({
      ...workspace,
      role,
    })),
    activeWorkspace,
    planCode: entitlementData.planCode,
    subscriptionStatus: entitlementData.subscriptionStatus,
    entitlements: entitlementData.entitlements,
    usage: entitlementData.usage,
  };
};

module.exports = { getCurrentContext };
