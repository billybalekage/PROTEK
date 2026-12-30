"use strict";

const { prisma } = require("../../../shared/infra/prisma");

const db = (tx) => tx || prisma;

const WORKSPACE_CONTEXT_SELECT = {
  id: true,
  name: true,
  type: true,
  status: true,
  organization: {
    select: { id: true, name: true, status: true },
  },
};

const findActiveMembership = (userId, workspaceId, tx) =>
  db(tx).workspaceMembership.findFirst({
    where: { userId, workspaceId, blockedAt: null },
    select: {
      role: true,
      workspace: { select: WORKSPACE_CONTEXT_SELECT },
    },
  });

const findActivePersonalMemberships = (userId, tx) =>
  db(tx).workspaceMembership.findMany({
    where: {
      userId,
      blockedAt: null,
      workspace: { is: { type: "PERSONAL" } },
    },
    take: 2,
    orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
    select: {
      role: true,
      workspace: { select: WORKSPACE_CONTEXT_SELECT },
    },
  });

const findWorkspaceIdByOrganizationId = (organizationId, tx) =>
  db(tx).organization.findUnique({
    where: { id: organizationId },
    select: { workspaceId: true },
  });

const createWorkspace = (data, tx) =>
  db(tx).workspace.create({
    data,
    select: { id: true, name: true, type: true, status: true },
  });

const createMembership = (data, tx) =>
  db(tx).workspaceMembership.create({
    data,
    select: { id: true, userId: true, workspaceId: true, role: true },
  });

const updateMembershipRole = (userId, workspaceId, role, tx) =>
  db(tx).workspaceMembership.update({
    where: { userId_workspaceId: { userId, workspaceId } },
    data: { role },
  });

const updateMembershipBlock = (userId, workspaceId, data, tx) =>
  db(tx).workspaceMembership.update({
    where: { userId_workspaceId: { userId, workspaceId } },
    data,
  });

const removeMembership = (userId, workspaceId, tx) =>
  db(tx).workspaceMembership.delete({
    where: { userId_workspaceId: { userId, workspaceId } },
  });

const transferOwnerRoles = async (
  workspaceId,
  currentOwnerId,
  nextOwnerId,
  tx,
) => {
  await updateMembershipRole(currentOwnerId, workspaceId, "ORG_ADMIN", tx);
  return updateMembershipRole(nextOwnerId, workspaceId, "OWNER", tx);
};

const createSubscription = async (
  { workspaceId, planCode, expectedWorkspaceType, status, seatCount = 1, now },
  tx,
) => {
  const plan = await db(tx).plan.findUnique({
    where: { code: planCode },
    select: { id: true, targetType: true, isActive: true },
  });
  if (
    !plan ||
    !plan.isActive ||
    plan.targetType !== expectedWorkspaceType
  ) {
    throw new Error(
      `Le plan actif ${planCode} de type ${expectedWorkspaceType} est introuvable.`,
    );
  }

  return db(tx).workspaceSubscription.create({
    data: {
      workspaceId,
      planId: plan.id,
      status,
      seatCount,
      ...(now && { createdAt: now }),
    },
  });
};

const countActiveOrganizationMembershipsByUser = (userId, tx) =>
  db(tx).workspaceMembership.count({
    where: {
      userId,
      blockedAt: null,
      workspace: { is: { type: "ORGANIZATION" } },
    },
  });

const listActiveMembershipsByUser = (userId, tx) =>
  db(tx).workspaceMembership.findMany({
    where: { userId, blockedAt: null },
    take: 100,
    orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
    select: {
      role: true,
      workspace: { select: WORKSPACE_CONTEXT_SELECT },
    },
  });

const listActivePlans = (targetType, tx) =>
  db(tx).plan.findMany({
    where: { targetType, isActive: true },
    take: 100,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      code: true,
      name: true,
      price: true,
      currency: true,
      billingInterval: true,
      features: { select: { key: true, value: true } },
    },
  });

const findActivePlanByCode = (code, targetType, tx) =>
  db(tx).plan.findFirst({
    where: { code, targetType, isActive: true },
    select: { id: true },
  });

const saveInitialPlanSelection = (workspaceId, data, tx) =>
  db(tx).workspaceSubscription.updateMany({
    where: { workspaceId, planSelectedAt: null },
    data,
  });

module.exports = {
  findActiveMembership,
  findActivePersonalMemberships,
  findWorkspaceIdByOrganizationId,
  createWorkspace,
  createMembership,
  updateMembershipRole,
  updateMembershipBlock,
  removeMembership,
  transferOwnerRoles,
  createSubscription,
  countActiveOrganizationMembershipsByUser,
  listActiveMembershipsByUser,
  listActivePlans,
  findActivePlanByCode,
  saveInitialPlanSelection,
};
