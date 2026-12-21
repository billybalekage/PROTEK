"use strict";

const { runInTransaction } = require("../../../shared/infra/prisma");
const audit = require("../../../shared/audit/audit.service");
const { ForbiddenError } = require("../../../shared/errors/auth.error");
const { NotFoundError } = require("../../../shared/errors/http.errors");
const ValidationError = require("../../../shared/errors/validator.error");
const {
  generateOpaqueToken,
  sha256,
} = require("../../auth/providers/hash.provider");
const organizationRepository = require("../repositories/organization.repository");
const membershipRepository = require("../repositories/membership.repository");
const invitationRepository = require("../repositories/invitation.repository");
const projectRepository = require("../repositories/project.repository");
const invitationMailer = require("./invitation.mail.service");

const assertCanManage = async (organizationId, userId) => {
  const membership = await membershipRepository.findByUserAndOrg(
    userId,
    organizationId,
  );
  if (!membership || !["OWNER", "ORG_ADMIN"].includes(membership.role)) {
    throw new ForbiddenError("Droits de gestion requis.");
  }
};

async function assertOwner(organizationId, userId) {
  const membership = await membershipRepository.findByUserAndOrg(
    userId,
    organizationId,
  );
  if (!membership || membership.role !== "OWNER") {
    throw new ForbiddenError("Seul le Propriétaire peut effectuer cette action.");
  }
}

function record(action, userId, organizationId, ipAddress, details = {}) {
  return audit.record({
    action,
    userId,
    organizationId,
    ipAddress,
    details: { organizationId, ...details },
  });
}

async function invite({ organizationId, userId, email, role }, { ipAddress, now = new Date() } = {}) {
  await assertCanManage(organizationId, userId);
  const organization = await organizationRepository.findById(organizationId);
  if (!organization) throw new NotFoundError("Organisation introuvable.");
  const subscription = await organizationRepository.findSubscription(
    organizationId,
  );
  const members = await membershipRepository.listByOrganization(organizationId);
  if (
    subscription &&
    members.filter(({ blockedAt }) => !blockedAt).length >=
      subscription.seatCount
  ) {
    throw new ValidationError([
      { field: "email", message: "Tous les sièges sont utilisés." },
    ]);
  }

  const token = generateOpaqueToken();
  const invitation = await invitationRepository.create({
    organizationId,
    email,
    role,
    tokenHash: sha256(token),
    expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
    invitedById: userId,
  });
  await record("MEMBER_INVITED", userId, organizationId, ipAddress, {
    invitationId: invitation.id,
    email,
    role,
  });
  await invitationMailer.sendInvitation({
    email,
    organizationName: organization.name,
    organizationId,
    invitationId: invitation.id,
    token,
  });
  return { invitation };
};

async function accept({ organizationId, userId, invitationId, token }, { ipAddress, now = new Date() } = {}) {
  const invitation = await invitationRepository.findActive(
    invitationId,
    organizationId,
    now,
  );
  if (!invitation || invitation.tokenHash !== sha256(token)) {
    throw new NotFoundError("Invitation invalide ou expirée.");
  }
  await runInTransaction(async (tx) => {
    await membershipRepository.create(
      userId,
      organizationId,
      invitation.role,
      tx,
    );
    await invitationRepository.updateStatus(invitation.id, "ACCEPTED", tx);
  });
  await record("MEMBER_INVITATION_ACCEPTED", userId, organizationId, ipAddress, {
    invitationId,
  });
  return { organizationId, role: invitation.role };
};

async function changeRole({ organizationId, userId, memberId, role }, { ipAddress } = {}) {
  await assertCanManage(organizationId, userId);
  const updated = await membershipRepository.updateRole(
    organizationId,
    memberId,
    role,
  );
  await record("MEMBER_ROLE_CHANGED", userId, organizationId, ipAddress, {
    memberId,
    role,
  });
  return updated;
};

async function remove({ organizationId, userId, memberId }, { ipAddress } = {}) {
  await assertCanManage(organizationId, userId);
  const target = await membershipRepository.findByUserAndOrg(
    memberId,
    organizationId,
  );
  if (!target) throw new NotFoundError("Membre introuvable.");
  if (target.role === "OWNER") {
    throw new ForbiddenError("Le Propriétaire doit transférer la propriété.");
  }
  await membershipRepository.remove(organizationId, memberId);
  await record("MEMBER_REMOVED", userId, organizationId, ipAddress, {
    memberId,
  });
  return { removed: true };
};

async function block({ organizationId, userId, memberId, reason }, { ipAddress, now = new Date() } = {}) {
  await assertCanManage(organizationId, userId);
  const target = await membershipRepository.findByUserAndOrg(
    memberId,
    organizationId,
  );
  if (!target) throw new NotFoundError("Membre introuvable.");
  if (target.role === "OWNER") {
    throw new ForbiddenError("Le Propriétaire ne peut pas être bloqué.");
  }
  const updated = await membershipRepository.block(organizationId, memberId, {
    blockedAt: now,
    blockedReason: reason,
    blockedById: userId,
  });
  await record("MEMBER_BLOCKED", userId, organizationId, ipAddress, {
    memberId,
    reason,
  });
  return updated;
};

async function reassignProjects({ organizationId, userId, memberId, projectIds, targetUserId }, { ipAddress } = {}) {
  await assertCanManage(organizationId, userId);
  let count = 0;
  await runInTransaction(async (tx) => {
    for (const projectId of projectIds) {
      const result = await projectRepository.reassignToUser(
        organizationId,
        projectId,
        targetUserId,
        tx,
      );
      count += result.count;
    }
  });
  await record(
    "MEMBER_PROJECTS_REASSIGNED",
    userId,
    organizationId,
    ipAddress,
    { memberId, targetUserId, count },
  );
  return { count };
};

async function transferOwner({ organizationId, userId, nextOwnerId }, { ipAddress } = {}) {
  await assertOwner(organizationId, userId);
  const result = await membershipRepository.transferOwner(
    organizationId,
    userId,
    nextOwnerId,
  );
  await record(
    "ORGANIZATION_OWNER_TRANSFERRED",
    userId,
    organizationId,
    ipAddress,
    { nextOwnerId },
  );
  return result;
};

async function adminTransferOwner({ organizationId, userId, nextOwnerId }, { ipAddress } = {}) {
  const members = await membershipRepository.listByOrganization(organizationId);
  const currentOwner = members.find(({ role }) => role === "OWNER");
  if (!currentOwner) throw new NotFoundError("Propriétaire introuvable.");
  const result = await membershipRepository.transferOwner(
    organizationId,
    currentOwner.userId,
    nextOwnerId,
  );
  await record(
    "ORGANIZATION_OWNER_REASSIGNED_BY_PROTEK",
    userId,
    organizationId,
    ipAddress,
    { nextOwnerId },
  );
  return result;
};

module.exports = {
  invite,
  accept,
  changeRole,
  remove,
  block,
  reassignProjects,
  transferOwner,
  adminTransferOwner,
};
