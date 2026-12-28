"use strict";

const { runInTransaction } = require("../../../shared/infra/prisma");
const audit = require("../../../shared/audit/audit.service");
const {
  AccountSuspendedError,
  EmailNotVerifiedError,
  TokenInvalidError,
} = require("../../../shared/errors/auth.error");
const userRepository = require("../../auth/repositories/user.repository");
const organizationRepository = require("../repositories/organization.repository");
const membershipRepository = require("../repositories/membership.repository");
const workspaceRepository = require("../../workspaces/repositories/workspace.repository");

const assertVerifiedUser = (user) => {
  if (!user) throw new TokenInvalidError();
  if (user.status === "SUSPENDED") throw new AccountSuspendedError();
  if (user.status !== "ACTIVE" || !user.emailVerifiedAt) {
    throw new EmailNotVerifiedError();
  }
};
async function createOrganization(
  { userId, ...organizationData },
  { ipAddress, now = new Date() } = {},
) {
  const user = await userRepository.findById(userId);
  assertVerifiedUser(user);

  const result = await runInTransaction(async (tx) => {
    const workspace = await workspaceRepository.createWorkspace(
      {
        name: organizationData.name,
        type: "ORGANIZATION",
        status: "ACTIVE",
        createdAt: now,
      },
      tx,
    );
    const organization = await organizationRepository.create(
      { ...organizationData, workspaceId: workspace.id },
      tx,
    );
    const membership = await membershipRepository.createOwner(
      userId,
      organization.id,
      tx,
    );
    await workspaceRepository.createMembership(
      {
        userId,
        workspaceId: workspace.id,
        role: "OWNER",
        joinedAt: now,
      },
      tx,
    );
    await workspaceRepository.createSubscription(
      {
        workspaceId: workspace.id,
        planCode: "TEAM_PRO",
        expectedWorkspaceType: "ORGANIZATION",
        status: "TRIAL",
        seatCount: 1,
        now,
      },
      tx,
    );
    await organizationRepository.createDefaultSubscription(
      organization.id,
      tx,
    );
    await audit.record(
      {
        action: "ORGANIZATION_CREATED",
        userId,
        ipAddress,
        details: {
          organizationId: organization.id,
          role: membership.role,
          createdAt: now.toISOString(),
        },
      },
      tx,
    );
    return { organization, membership };
  });

  return {
    organization: result.organization,
    role: result.membership.role,
  };
};

module.exports = { create: createOrganization };
