"use strict";

const {
  runInTransaction,
  runInSerializableTransaction,
} = require("../../../shared/infra/prisma");
const audit = require("../../../shared/audit/audit.service");
const { ForbiddenError } = require("../../../shared/errors/auth.error");
const { NotFoundError } = require("../../../shared/errors/http.errors");
const {
  generateOpaqueToken,
  sha256,
} = require("../../auth/providers/hash.provider");
const organizationRepository = require("../repositories/organization.repository");
const membershipRepository = require("../repositories/membership.repository");
const invitationRepository = require("../repositories/invitation.repository");
const projectRepository = require("../repositories/project.repository");
const workspaceRepository = require("../../workspaces/repositories/workspace.repository");
const invitationMailer = require("./invitation.mail.service");
const userRepository = require("../../auth/repositories/user.repository");
const entitlementsService = require("../../workspaces/services/entitlements.service");

const getOrganizationWorkspaceId = async (organizationId, tx) => {
  const organization =
    await workspaceRepository.findWorkspaceIdByOrganizationId(
      organizationId,
      tx,
    );
  if (!organization?.workspaceId) {
    throw new NotFoundError("Workspace de l'organisation introuvable.");
  }
  return organization.workspaceId;
};

const assertCanManage = async (organizationId, userId, tx) => {
  const membership = await membershipRepository.findByUserAndOrg(
    userId,
    organizationId,
    tx,
  );
  if (!membership || !["OWNER", "ORG_ADMIN"].includes(membership.role)) {
    throw new ForbiddenError("Droits de gestion requis.");
  }
};

const assertOrgWritable = async (organizationId, tx) => {
  const organization = await organizationRepository.findById(
    organizationId,
    tx,
  );
  if (!organization) throw new NotFoundError("Organisation introuvable.");
  if (
    organization.status === "SUSPENDED" ||
    organization.status === "DELETION_PENDING"
  ) {
    throw new ForbiddenError("Organisation en lecture seule.");
  }
  return organization;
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

function record(action, userId, organizationId, ipAddress, details = {}, tx) {
  return audit.record({
    action,
    userId,
    organizationId,
    ipAddress,
    details: { organizationId, ...details },
  }, tx);
}

async function invite({ organizationId, userId, email, role }, { ipAddress, now = new Date() } = {}) {
  const token = generateOpaqueToken();
  const { invitation, organization } = await runInSerializableTransaction(
    async (tx) => {
      await assertCanManage(organizationId, userId, tx);
      const organization = await assertOrgWritable(organizationId, tx);
      const workspaceId = await getOrganizationWorkspaceId(organizationId, tx);
      const { usage } = await entitlementsService.getWorkspaceEntitlements(
        workspaceId,
        { now, tx },
      );
      await entitlementsService.assertWithinLimit(
        workspaceId,
        "max_members",
        usage.members.used,
        { tx },
      );
      const created = await invitationRepository.create(
        {
          organizationId,
          email,
          role,
          tokenHash: sha256(token),
          expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
          invitedById: userId,
        },
        tx,
      );
      await record(
        "MEMBER_INVITED",
        userId,
        organizationId,
        ipAddress,
        {
          invitationId: created.id,
          email,
          role,
        },
        tx,
      );
      return { invitation: created, organization };
    },
  );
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
  await assertOrgWritable(organizationId);
  const invitation = await invitationRepository.findActive(
    invitationId,
    organizationId,
    now,
  );
  if (!invitation || invitation.tokenHash !== sha256(token)) {
    throw new NotFoundError("Invitation invalide ou expirée.");
  }
  const user = await userRepository.findAuthById(userId);
  if (!user || user.email.toLowerCase() !== invitation.email.toLowerCase()) {
    throw new ForbiddenError(
      "Cette invitation appartient à une autre adresse e-mail.",
    );
  }
  await runInSerializableTransaction(async (tx) => {
    await assertOrgWritable(organizationId, tx);
    const accepted = await invitationRepository.updateStatusIfPending(
      invitation.id,
      organizationId,
      now,
      tx,
    );
    if (!accepted) {
      throw new NotFoundError("Invitation invalide ou expirée.");
    }
    const workspaceId = await getOrganizationWorkspaceId(organizationId, tx);
    const { usage } = await entitlementsService.getWorkspaceEntitlements(
      workspaceId,
      { now, tx },
    );
    await entitlementsService.assertWithinLimit(
      workspaceId,
      "max_members",
      usage.members.used,
      { tx },
    );
    const membership = await membershipRepository.create(
      userId,
      organizationId,
      invitation.role,
      tx,
    );
    await workspaceRepository.createMembership(
      {
        userId,
        workspaceId,
        role: invitation.role,
        joinedAt: membership.joinedAt,
      },
      tx,
    );
    await record(
      "MEMBER_INVITATION_ACCEPTED",
      userId,
      organizationId,
      ipAddress,
      { invitationId },
      tx,
    );
  });
  return { organizationId, role: invitation.role };
};

async function changeRole({ organizationId, userId, memberId, role }, { ipAddress } = {}) {
  await assertCanManage(organizationId, userId);
  await assertOrgWritable(organizationId);
  const target = await membershipRepository.findAnyByUserAndOrg(
    memberId,
    organizationId,
  );
  if (!target) throw new NotFoundError("Membre introuvable.");
  if (target.role === "OWNER" || role === "OWNER") {
    throw new ForbiddenError(
      "Le rôle OWNER ne peut être modifié. Utilisez un transfert de propriété.",
    );
  }
  const updated = await runInTransaction(async (tx) => {
    const workspaceId = await getOrganizationWorkspaceId(organizationId, tx);
    const changed = await membershipRepository.updateRole(
      organizationId,
      memberId,
      role,
      tx,
    );
    await workspaceRepository.updateMembershipRole(
      memberId,
      workspaceId,
      role,
      tx,
    );
    await record(
      "MEMBER_ROLE_CHANGED",
      userId,
      organizationId,
      ipAddress,
      { memberId, role },
      tx,
    );
    return changed;
  });
  return updated;
};

async function remove({ organizationId, userId, memberId }, { ipAddress } = {}) {
  await assertCanManage(organizationId, userId);
  const target = await membershipRepository.findAnyByUserAndOrg(
    memberId,
    organizationId,
  );
  if (!target) throw new NotFoundError("Membre introuvable.");
  if (target.role === "OWNER") {
    throw new ForbiddenError("Le Propriétaire doit transférer la propriété.");
  }
  await runInTransaction(async (tx) => {
    const workspaceId = await getOrganizationWorkspaceId(organizationId, tx);
    await membershipRepository.remove(organizationId, memberId, tx);
    await workspaceRepository.removeMembership(memberId, workspaceId, tx);
    await record(
      "MEMBER_REMOVED",
      userId,
      organizationId,
      ipAddress,
      { memberId },
      tx,
    );
  });
  return { removed: true };
};

async function block({ organizationId, userId, memberId, reason }, { ipAddress, now = new Date() } = {}) {
  await assertCanManage(organizationId, userId);
  const target = await membershipRepository.findAnyByUserAndOrg(
    memberId,
    organizationId,
  );
  if (!target) throw new NotFoundError("Membre introuvable.");
  if (target.role === "OWNER") {
    throw new ForbiddenError("Le Propriétaire ne peut pas être bloqué.");
  }
  const updated = await runInTransaction(async (tx) => {
    const workspaceId = await getOrganizationWorkspaceId(organizationId, tx);
    const blocked = await membershipRepository.block(
      organizationId,
      memberId,
      {
        blockedAt: now,
        blockedReason: reason,
        blockedById: userId,
      },
      tx,
    );
    await workspaceRepository.updateMembershipBlock(
      memberId,
      workspaceId,
      {
        blockedAt: now,
        blockedReason: reason,
        blockedById: userId,
      },
      tx,
    );
    await record(
      "MEMBER_BLOCKED",
      userId,
      organizationId,
      ipAddress,
      { memberId, reason },
      tx,
    );
    return blocked;
  });
  return updated;
};

async function reassignProjects({ organizationId, workspaceId, userId, memberId, projectIds, targetUserId }, { ipAddress } = {}) {
  if (!workspaceId) {
    throw new ForbiddenError("Un workspace actif est requis.");
  }
  await assertCanManage(organizationId, userId);
  const target = await membershipRepository.findAnyByUserAndOrg(
    targetUserId,
    organizationId,
  );
  if (!target || target.blockedAt) {
    throw new ForbiddenError("La cible doit être un membre actif.");
  }
  let count = 0;
  await runInTransaction(async (tx) => {
    for (const projectId of projectIds) {
      const result = await projectRepository.reassignToUser(
        workspaceId,
        projectId,
        memberId,
        targetUserId,
        tx,
      );
      count += result.count;
    }
    await record(
      "MEMBER_PROJECTS_REASSIGNED",
      userId,
      organizationId,
      ipAddress,
      { memberId, targetUserId, count },
      tx,
    );
  });
  return { count };
};

async function transferOwner({ organizationId, userId, nextOwnerId }, { ipAddress } = {}) {
  await assertOwner(organizationId, userId);
  await assertOrgWritable(organizationId);
  const result = await runInTransaction(async (tx) => {
    const nextOwner = await membershipRepository.findAnyByUserAndOrg(
      nextOwnerId,
      organizationId,
      tx,
    );
    if (!nextOwner || nextOwner.blockedAt) {
      throw new ForbiddenError("Le nouveau propriétaire doit être un membre actif.");
    }
    const workspaceId = await getOrganizationWorkspaceId(organizationId, tx);
    const transferred = await membershipRepository.transferOwner(
      organizationId,
      userId,
      nextOwnerId,
      tx,
    );
    await workspaceRepository.transferOwnerRoles(
      workspaceId,
      userId,
      nextOwnerId,
      tx,
    );
    await record(
      "ORGANIZATION_OWNER_TRANSFERRED",
      userId,
      organizationId,
      ipAddress,
      { nextOwnerId },
      tx,
    );
    return transferred;
  });
  return result;
};

async function adminTransferOwner({ organizationId, userId, nextOwnerId }, { ipAddress } = {}) {
  await assertOrgWritable(organizationId);
  const result = await runInTransaction(async (tx) => {
    const members = await membershipRepository.listByOrganization(
      organizationId,
      tx,
    );
    const currentOwner = members.find(({ role }) => role === "OWNER");
    if (!currentOwner) throw new NotFoundError("Propriétaire introuvable.");
    const nextOwner = await membershipRepository.findAnyByUserAndOrg(
      nextOwnerId,
      organizationId,
      tx,
    );
    if (!nextOwner || nextOwner.blockedAt) {
      throw new ForbiddenError("Le nouveau propriétaire doit être un membre actif.");
    }
    const workspaceId = await getOrganizationWorkspaceId(organizationId, tx);
    const transferred = await membershipRepository.transferOwner(
      organizationId,
      currentOwner.userId,
      nextOwnerId,
      tx,
    );
    await workspaceRepository.transferOwnerRoles(
      workspaceId,
      currentOwner.userId,
      nextOwnerId,
      tx,
    );
    await record(
      "ORGANIZATION_OWNER_REASSIGNED_BY_PROTEK",
      userId,
      organizationId,
      ipAddress,
      { nextOwnerId },
      tx,
    );
    return transferred;
  });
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
