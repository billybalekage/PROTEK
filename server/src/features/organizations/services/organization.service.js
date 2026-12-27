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
    const organization = await organizationRepository.create(
      organizationData,
      tx,
    );
    const membership = await membershipRepository.createOwner(
      userId,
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
