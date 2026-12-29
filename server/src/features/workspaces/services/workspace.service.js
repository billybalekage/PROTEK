"use strict";

const { runInTransaction } = require("../../../shared/infra/prisma");
const audit = require("../../../shared/audit/audit.service");
const { ForbiddenError } = require("../../../shared/errors/auth.error");
const ValidationError = require("../../../shared/errors/validator.error");
const workspaceRepository = require("../repositories/workspace.repository");
const entitlementsService = require("./entitlements.service");

const FREE_PLAN_CODE = "FREE_PERSONAL";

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
    requestedPlanCode: entitlementData.requestedPlanCode ?? null,
    entitlements: entitlementData.entitlements,
    usage: entitlementData.usage,
    needsPlanSelection:
      activeWorkspace.role === "OWNER" && !entitlementData.planSelected,
  };
};

const serializePlan = ({ price, features, ...plan }) => ({
  ...plan,
  price: Number(price),
  features: Object.fromEntries(features.map(({ key, value }) => [key, value])),
});

const listPlans = async ({ activeWorkspace }) => {
  const plans = await workspaceRepository.listActivePlans(activeWorkspace.type);
  return plans.map(serializePlan);
};

const selectPlan = async (
  { userId, activeWorkspace, planCode },
  { ipAddress, now = new Date() } = {},
) => {
  if (activeWorkspace.role !== "OWNER") {
    throw new ForbiddenError("Seul le propriétaire peut choisir le plan.");
  }

  return runInTransaction(async (tx) => {
    const plans = await workspaceRepository.listActivePlans(
      activeWorkspace.type,
      tx,
    );
    const selectedPlan = plans.find((plan) => plan.code === planCode);
    if (!selectedPlan) {
      throw new ValidationError([
        { field: "planCode", message: "Plan indisponible pour cet espace." },
      ]);
    }

    const isFreePlan = planCode === FREE_PLAN_CODE;
    const result = await workspaceRepository.saveInitialPlanSelection(
      activeWorkspace.id,
      {
        planSelectedAt: now,
        requestedPlanCode: isFreePlan ? null : planCode,
        ...(isFreePlan && { planId: selectedPlan.id }),
      },
      tx,
    );
    if (result.count !== 1) {
      throw new ForbiddenError("Le plan de cet espace a déjà été choisi.");
    }

    await audit.record(
      {
        action: "PLAN_SELECTED",
        userId,
        ipAddress,
        details: { workspaceId: activeWorkspace.id, planCode },
      },
      tx,
    );
    return { planCode, paymentRequired: !isFreePlan };
  });
};

module.exports = { getCurrentContext, listPlans, selectPlan };
