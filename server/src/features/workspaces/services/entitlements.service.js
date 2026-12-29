"use strict";

const AppError = require("../../../shared/errors/AppError");
const { ForbiddenError } = require("../../../shared/errors/auth.error");
const entitlementsRepository = require("../repositories/entitlements.repository");

// ACTIVE/TRIAL allow new actions; delinquent or cancelled subscriptions are read-only.
const ACTIVE_SUBSCRIPTION_STATUSES = new Set(["ACTIVE", "TRIAL", "TRIALING"]);
const QUOTA_KEYS = new Set(["max_projects", "max_members"]);
const BOOLEAN_FEATURE_KEYS = new Set(["export_pdf"]);

const configurationError = (message) =>
  new AppError(message, { code: "ENTITLEMENT_CONFIGURATION_INVALID" });

const normalizeFeatureValue = (key, value) => {
  if (BOOLEAN_FEATURE_KEYS.has(key)) {
    if (typeof value !== "boolean") {
      throw configurationError(`La capacité ${key} doit être booléenne.`);
    }
    return value;
  }
  if (
    value !== null &&
    !["boolean", "number", "string"].includes(typeof value)
  ) {
    throw configurationError(`La capacité ${key} a une valeur invalide.`);
  }
  if (typeof value === "number" && !Number.isFinite(value)) {
    throw configurationError(`La capacité ${key} a une valeur invalide.`);
  }
  if (QUOTA_KEYS.has(key)) {
    if (!Number.isInteger(value) || value < -1) {
      throw configurationError(`Le quota ${key} doit être un entier >= -1.`);
    }
  }
  return value;
};

const loadPlanContext = async (workspaceId, tx) => {
  const subscription =
    await entitlementsRepository.findWorkspaceSubscription(workspaceId, tx);
  if (!subscription) {
    throw new ForbiddenError(
      "Aucun abonnement de workspace ne permet cette action.",
    );
  }
  if (subscription.plan.targetType !== subscription.workspace.type) {
    throw configurationError(
      "Le plan souscrit ne correspond pas au type du workspace.",
    );
  }
  const entitlements = Object.fromEntries(
    subscription.plan.features.map(({ key, value }) => [
      key,
      normalizeFeatureValue(key, value),
    ]),
  );
  for (const quotaKey of QUOTA_KEYS) {
    if (!(quotaKey in entitlements)) entitlements[quotaKey] = 0;
  }
  for (const featureKey of BOOLEAN_FEATURE_KEYS) {
    if (!(featureKey in entitlements)) entitlements[featureKey] = false;
  }
  return { subscription, entitlements };
};

const isSubscriptionUsable = (status) =>
  ACTIVE_SUBSCRIPTION_STATUSES.has(status);

const assertSubscriptionUsable = (status) => {
  if (!isSubscriptionUsable(status)) {
    throw new ForbiddenError(
      "L'abonnement de ce workspace n'autorise pas de nouvelles actions.",
    );
  }
};

const effectiveLimit = (planLimit, seatCount) => {
  if (seatCount === null || seatCount === undefined) return planLimit;
  if (seatCount < -1 || !Number.isInteger(seatCount)) {
    throw configurationError("Le nombre de sièges souscrits est invalide.");
  }
  if (planLimit === -1) return seatCount;
  if (seatCount === -1) return planLimit;
  return Math.min(planLimit, seatCount);
};

const assertCanUseFeature = async (workspaceId, featureKey, { tx } = {}) => {
  const { subscription, entitlements } = await loadPlanContext(
    workspaceId,
    tx,
  );
  assertSubscriptionUsable(subscription.status);
  if (entitlements[featureKey] !== true) {
    throw new ForbiddenError(
      `La fonctionnalité ${featureKey} n'est pas incluse dans l'abonnement.`,
    );
  }
};

const assertWithinLimit = async (
  workspaceId,
  limitKey,
  currentCount,
  { tx } = {},
) => {
  const { subscription, entitlements } = await loadPlanContext(
    workspaceId,
    tx,
  );
  assertSubscriptionUsable(subscription.status);
  if (!Number.isInteger(currentCount) || currentCount < 0) {
    throw configurationError("Le nombre d'éléments utilisés est invalide.");
  }
  const planLimit = entitlements[limitKey] ?? 0;
  if (!Number.isInteger(planLimit) || planLimit < -1) {
    throw configurationError(`Le quota ${limitKey} est invalide.`);
  }
  const limit =
    limitKey === "max_members"
      ? effectiveLimit(planLimit, subscription.seatCount)
      : planLimit;
  if (limit !== -1 && currentCount >= limit) {
    throw new ForbiddenError(
      `La limite ${limitKey} est atteinte (${limit}).`,
    );
  }
};

const getWorkspaceEntitlements = async (
  workspaceId,
  { now = new Date(), tx } = {},
) => {
  const { subscription, entitlements } = await loadPlanContext(
    workspaceId,
    tx,
  );
  const organizationId = subscription.workspace.organization?.id;
  const [usedProjects, activeMembers, pendingInvitations] = await Promise.all([
    entitlementsRepository.countProjects(workspaceId, tx),
    entitlementsRepository.countActiveMembers(workspaceId, tx),
    entitlementsRepository.countPendingInvitations(organizationId, now, tx),
  ]);
  const projectLimit = entitlements.max_projects;
  const memberLimit = effectiveLimit(
    entitlements.max_members,
    subscription.seatCount,
  );
  const usedMembers = activeMembers + pendingInvitations;

  return {
    planSelected: Boolean(subscription.planSelectedAt),
    requestedPlanCode: subscription.requestedPlanCode ?? null,
    planCode: subscription.plan.code,
    subscriptionStatus: subscription.status,
    subscriptionUsable: isSubscriptionUsable(subscription.status),
    entitlements,
    usage: {
      projects: { used: usedProjects, limit: projectLimit },
      members: {
        used: usedMembers,
        limit: memberLimit,
        seatCount: subscription.seatCount,
        active: activeMembers,
        pendingInvitations,
      },
      used_projects: usedProjects,
      used_members: usedMembers,
    },
  };
};

module.exports = {
  getWorkspaceEntitlements,
  assertCanUseFeature,
  assertWithinLimit,
};
