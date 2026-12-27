"use strict";

jest.mock("../../../shared/infra/prisma", () => ({
  runInTransaction: jest.fn((callback) => callback({})),
}));
jest.mock("../../../shared/audit/audit.service");
jest.mock("../repositories/membership.repository");
jest.mock("../repositories/organization.repository");
jest.mock("../repositories/invitation.repository");
jest.mock("../repositories/project.repository");
jest.mock("../services/invitation.mail.service");
jest.mock("../../auth/providers/hash.provider", () => ({
  generateOpaqueToken: jest.fn(() => "opaque-invitation-token"),
  sha256: jest.fn((value) => `hash:${value}`),
}));

const membershipRepository = require("../repositories/membership.repository");
const organizationRepository = require("../repositories/organization.repository");
const invitationRepository = require("../repositories/invitation.repository");
const invitationMailer = require("../services/invitation.mail.service");
const service = require("../services/member.service");
const { ForbiddenError } = require("../../../shared/errors/auth.error");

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
  invitationRepository.create.mockResolvedValue({
    id: "invitation-1",
    organizationId: "org-1",
    email: "member@example.cd",
    role: "TECHNICIAN",
  });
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

test("rejects projects reassigned to a blocked member", async () => {
  membershipRepository.findAnyByUserAndOrg.mockResolvedValue({
    organizationId: "org-1",
    role: "TECHNICIAN",
    blockedAt: new Date("2026-12-21T08:00:00Z"),
  });

  await expect(
    service.reassignProjects({
      organizationId: "org-1",
      userId: "owner-1",
      memberId: "member-1",
      projectIds: ["00000000-0000-4000-8000-000000000001"],
      targetUserId: "00000000-0000-4000-8000-000000000002",
    }),
  ).rejects.toBeInstanceOf(ForbiddenError);
});
