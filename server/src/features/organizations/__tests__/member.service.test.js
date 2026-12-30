"use strict";

jest.mock("../../../shared/infra/prisma", () => ({
  runInTransaction: jest.fn((callback) => callback({})),
  runInSerializableTransaction: jest.fn((callback) => callback({})),
}));
jest.mock("../../../shared/audit/audit.service");
jest.mock("../repositories/membership.repository");
jest.mock("../repositories/organization.repository");
jest.mock("../repositories/invitation.repository");
jest.mock("../repositories/project.repository");
jest.mock("../services/invitation.mail.service");
jest.mock("../../auth/repositories/user.repository");
jest.mock("../../workspaces/repositories/workspace.repository");
jest.mock("../../workspaces/services/entitlements.service");
jest.mock("../../auth/providers/hash.provider", () => ({
  generateOpaqueToken: jest.fn(() => "opaque-invitation-token"),
  sha256: jest.fn((value) => `hash:${value}`),
}));

const membershipRepository = require("../repositories/membership.repository");
const organizationRepository = require("../repositories/organization.repository");
const invitationRepository = require("../repositories/invitation.repository");
const userRepository = require("../../auth/repositories/user.repository");
const workspaceRepository = require("../../workspaces/repositories/workspace.repository");
const entitlementsService = require("../../workspaces/services/entitlements.service");
const { runInSerializableTransaction } = require("../../../shared/infra/prisma");
const invitationMailer = require("../services/invitation.mail.service");
const service = require("../services/member.service");
const { ForbiddenError } = require("../../../shared/errors/auth.error");
const NOW = new Date("2026-12-21T08:00:00Z");

beforeEach(() => {
  jest.clearAllMocks();
  membershipRepository.findByUserAndOrg.mockResolvedValue({
    organizationId: "org-1",
    role: "OWNER",
  });
  membershipRepository.findAnyByUserAndOrg.mockResolvedValue({
    organizationId: "org-1",
    role: "OWNER",
    blockedAt: null,
  });
  organizationRepository.findSubscription.mockResolvedValue(null);
  organizationRepository.findById.mockResolvedValue({
    id: "org-1",
    name: "Kivu Énergie",
  });
  membershipRepository.listByOrganization.mockResolvedValue([]);
  membershipRepository.findOwnerByOrganization.mockResolvedValue({
    userId: "owner-current",
  });
  entitlementsService.getWorkspaceEntitlements.mockResolvedValue({
    usage: { members: { used: 0 } },
  });
  entitlementsService.assertWithinLimit.mockResolvedValue(undefined);
  invitationRepository.create.mockResolvedValue({
    id: "invitation-1",
    organizationId: "org-1",
    email: "member@example.cd",
    role: "TECHNICIAN",
  });
  workspaceRepository.findWorkspaceIdByOrganizationId.mockResolvedValue({
    workspaceId: "workspace-1",
  });
  workspaceRepository.createMembership.mockResolvedValue({
    id: "workspace-membership-1",
  });
  workspaceRepository.updateMembershipRole.mockResolvedValue({});
  workspaceRepository.updateMembershipBlock.mockResolvedValue({});
  workspaceRepository.removeMembership.mockResolvedValue({});
  workspaceRepository.transferOwnerRoles.mockResolvedValue({});
});

test("admin owner transfer queries only the current owner in the organization", async () => {
  await service.adminTransferOwner({
    organizationId: "org-1",
    userId: "admin-1",
    nextOwnerId: "owner-next",
  });

  expect(membershipRepository.findOwnerByOrganization).toHaveBeenCalledWith(
    "org-1",
    {},
  );
  expect(membershipRepository.listByOrganization).not.toHaveBeenCalled();
  expect(membershipRepository.transferOwner).toHaveBeenCalledWith(
    "org-1",
    "owner-current",
    "owner-next",
    {},
  );
});

test("does not allow removing the organization owner", async () => {
  await expect(
    service.remove({
      organizationId: "org-1",
      userId: "owner-1",
      memberId: "owner-1",
    }),
  ).rejects.toBeInstanceOf(ForbiddenError);

  expect(membershipRepository.remove).not.toHaveBeenCalled();
});

test("creates and sends an invitation without exposing the token", async () => {
  const result = await service.invite(
    {
      organizationId: "org-1",
      userId: "owner-1",
      email: "member@example.cd",
      role: "TECHNICIAN",
    },
    { ipAddress: "127.0.0.1", now: new Date("2026-12-21T08:00:00Z") },
  );

  expect(invitationRepository.create).toHaveBeenCalledWith(
    expect.objectContaining({
      organizationId: "org-1",
      email: "member@example.cd",
      role: "TECHNICIAN",
      tokenHash: "hash:opaque-invitation-token",
    }),
    {},
  );
  expect(invitationMailer.sendInvitation).toHaveBeenCalledWith(
    expect.objectContaining({
      email: "member@example.cd",
      organizationName: "Kivu Énergie",
      token: "opaque-invitation-token",
    }),
  );
  expect(result).not.toHaveProperty("token");
  expect(entitlementsService.assertWithinLimit).toHaveBeenCalledWith(
    "workspace-1",
    "max_members",
    0,
    { tx: {} },
  );
  expect(runInSerializableTransaction).toHaveBeenCalledTimes(1);
});

test("blocks an invitation when member capacity is full", async () => {
  entitlementsService.getWorkspaceEntitlements.mockResolvedValue({
    usage: { members: { used: 10 } },
  });
  entitlementsService.assertWithinLimit.mockRejectedValue(
    new ForbiddenError("Limite max_members atteinte (10)."),
  );

  await expect(
    service.invite({
      organizationId: "org-1",
      userId: "owner-1",
      email: "member@example.cd",
      role: "TECHNICIAN",
    }),
  ).rejects.toBeInstanceOf(ForbiddenError);

  expect(invitationRepository.create).not.toHaveBeenCalled();
  expect(invitationMailer.sendInvitation).not.toHaveBeenCalled();
});

test("plan capacity does not grant invitation-management role permissions", async () => {
  membershipRepository.findByUserAndOrg.mockResolvedValue({
    organizationId: "org-1",
    role: "TECHNICIAN",
  });

  await expect(
    service.invite({
      organizationId: "org-1",
      userId: "technician-1",
      email: "member@example.cd",
      role: "READER",
    }),
  ).rejects.toBeInstanceOf(ForbiddenError);

  expect(entitlementsService.assertWithinLimit).not.toHaveBeenCalled();
  expect(invitationRepository.create).not.toHaveBeenCalled();
});

test("adds an accepted invite to the workspace membership in the same transaction", async () => {
  const invitation = {
    id: "invitation-1",
    email: "member@example.cd",
    role: "TECHNICIAN",
    tokenHash: "hash:opaque-invitation-token",
  };
  invitationRepository.findActive.mockResolvedValue(invitation);
  invitationRepository.updateStatusIfPending.mockResolvedValue(true);
  userRepository.findAuthById.mockResolvedValue({
    id: "member-1",
    email: invitation.email,
  });
  membershipRepository.create.mockResolvedValue({
    id: "user-organization-1",
    joinedAt: NOW,
  });

  await expect(
    service.accept(
      {
        organizationId: "org-1",
        userId: "member-1",
        invitationId: invitation.id,
        token: "opaque-invitation-token",
      },
      { now: NOW },
    ),
  ).resolves.toEqual({ organizationId: "org-1", role: "TECHNICIAN" });

  expect(workspaceRepository.createMembership).toHaveBeenCalledWith(
    {
      userId: "member-1",
      workspaceId: "workspace-1",
      role: "TECHNICIAN",
      joinedAt: NOW,
    },
    {},
  );
  expect(runInSerializableTransaction).toHaveBeenCalledTimes(1);
});

test("rejects owner role changes and role reassignment to OWNER", async () => {
  membershipRepository.findAnyByUserAndOrg.mockResolvedValue({
    organizationId: "org-1",
    role: "OWNER",
    blockedAt: null,
  });

  await expect(
    service.changeRole({
      organizationId: "org-1",
      userId: "owner-1",
      memberId: "owner-1",
      role: "ORG_ADMIN",
    }),
  ).rejects.toBeInstanceOf(ForbiddenError);

  await expect(
    service.changeRole({
      organizationId: "org-1",
      userId: "owner-1",
      memberId: "member-1",
      role: "OWNER",
    }),
  ).rejects.toBeInstanceOf(ForbiddenError);

  expect(membershipRepository.updateRole).not.toHaveBeenCalled();
});

test("keeps a changed organization role in the workspace membership", async () => {
  membershipRepository.findAnyByUserAndOrg.mockResolvedValue({
    organizationId: "org-1",
    role: "TECHNICIAN",
    blockedAt: null,
  });
  membershipRepository.updateRole.mockResolvedValue({
    organizationId: "org-1",
    role: "ORG_ADMIN",
  });

  await service.changeRole({
    organizationId: "org-1",
    userId: "owner-1",
    memberId: "member-1",
    role: "ORG_ADMIN",
  });

  expect(workspaceRepository.updateMembershipRole).toHaveBeenCalledWith(
    "member-1",
    "workspace-1",
    "ORG_ADMIN",
    {},
  );
});

test("removes the workspace membership with the legacy organization membership", async () => {
  membershipRepository.findAnyByUserAndOrg.mockResolvedValue({
    organizationId: "org-1",
    role: "TECHNICIAN",
    blockedAt: null,
  });

  await service.remove({
    organizationId: "org-1",
    userId: "owner-1",
    memberId: "member-1",
  });

  expect(workspaceRepository.removeMembership).toHaveBeenCalledWith(
    "member-1",
    "workspace-1",
    {},
  );
});

test("keeps workspace membership blocked state in sync with organization membership", async () => {
  const blockedMember = {
    organizationId: "org-1",
    role: "TECHNICIAN",
    blockedAt: null,
  };
  membershipRepository.findAnyByUserAndOrg.mockResolvedValue(blockedMember);
  membershipRepository.block.mockResolvedValue({
    ...blockedMember,
    blockedAt: NOW,
  });

  await service.block(
    {
      organizationId: "org-1",
      userId: "owner-1",
      memberId: "member-1",
      reason: "Policy violation",
    },
    { now: NOW },
  );

  expect(workspaceRepository.updateMembershipBlock).toHaveBeenCalledWith(
    "member-1",
    "workspace-1",
    {
      blockedAt: NOW,
      blockedReason: "Policy violation",
      blockedById: "owner-1",
    },
    {},
  );
});

test("rejects projects reassigned to a blocked member", async () => {
  membershipRepository.findAnyByUserAndOrg.mockResolvedValue({
    organizationId: "org-1",
    role: "TECHNICIAN",
    blockedAt: new Date("2026-12-21T08:00:00Z"),
  });

  await expect(
    service.reassignProjects({
      organizationId: "org-1",
      workspaceId: "workspace-1",
      userId: "owner-1",
      memberId: "member-1",
      projectIds: ["00000000-0000-4000-8000-000000000001"],
      targetUserId: "00000000-0000-4000-8000-000000000002",
    }),
  ).rejects.toBeInstanceOf(ForbiddenError);
});
