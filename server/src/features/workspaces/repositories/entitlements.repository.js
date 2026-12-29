"use strict";

const { prisma } = require("../../../shared/infra/prisma");

const db = (tx) => tx || prisma;

const findWorkspaceSubscription = (workspaceId, tx) =>
  db(tx).workspaceSubscription.findUnique({
    where: { workspaceId },
    select: {
      planSelectedAt: true,
      requestedPlanCode: true,
      status: true,
      seatCount: true,
      currentPeriodEnd: true,
      workspace: {
        select: {
          type: true,
          organization: { select: { id: true } },
        },
      },
      plan: {
        select: {
          code: true,
          targetType: true,
          features: { select: { key: true, value: true } },
        },
      },
    },
  });

const countProjects = (workspaceId, tx) =>
  db(tx).project.count({ where: { workspaceId } });

const countActiveMembers = (workspaceId, tx) =>
  db(tx).workspaceMembership.count({
    where: { workspaceId, blockedAt: null },
  });

const countPendingInvitations = (organizationId, now, tx) =>
  organizationId
    ? db(tx).invitation.count({
        where: {
          organizationId,
          status: "PENDING",
          expiresAt: { gt: now },
        },
      })
    : Promise.resolve(0);

module.exports = {
  findWorkspaceSubscription,
  countProjects,
  countActiveMembers,
  countPendingInvitations,
};
