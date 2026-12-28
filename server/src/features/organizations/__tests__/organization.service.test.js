"use strict";

jest.mock("../../../shared/infra/prisma", () => ({
  runInTransaction: jest.fn((callback) => callback({})),
}));
jest.mock("../../../shared/audit/audit.service");
jest.mock("../../auth/repositories/user.repository");
jest.mock("../repositories/organization.repository");
jest.mock("../repositories/membership.repository");
jest.mock("../../workspaces/repositories/workspace.repository");

const audit = require("../../../shared/audit/audit.service");
const { runInTransaction } = require("../../../shared/infra/prisma");
const userRepository = require("../../auth/repositories/user.repository");
const organizationRepository = require("../repositories/organization.repository");
const membershipRepository = require("../repositories/membership.repository");
const workspaceRepository = require("../../workspaces/repositories/workspace.repository");
const {
  EmailNotVerifiedError,
} = require("../../../shared/errors/auth.error");
const organizationService = require("../services/organization.service");

const NOW = new Date("2026-12-21T06:12:12Z");
const input = {
  userId: "user-1",
  name: "Kivu Énergie",
  country: "RDC",
  city: "Goma",
  sector: "ELECTRICAL_INSTALLATION",
  teamSize: "ONE_TO_TWO",
};

beforeEach(() => {
  jest.clearAllMocks();
  runInTransaction.mockImplementation((callback) => callback({}));
  userRepository.findById.mockResolvedValue({
    id: "user-1",
    status: "ACTIVE",
    emailVerifiedAt: NOW,
  });
  organizationRepository.create.mockResolvedValue({
    id: "org-1",
    ...input,
  });
  membershipRepository.createOwner.mockResolvedValue({
    organizationId: "org-1",
    role: "OWNER",
  });
  organizationRepository.createDefaultSubscription.mockResolvedValue({
    organizationId: "org-1",
    status: "TRIAL",
  });
  workspaceRepository.createWorkspace.mockResolvedValue({
    id: "workspace-1",
    type: "ORGANIZATION",
  });
  workspaceRepository.createMembership.mockResolvedValue({
    workspaceId: "workspace-1",
    role: "OWNER",
  });
  workspaceRepository.createSubscription.mockResolvedValue({
    workspaceId: "workspace-1",
    status: "TRIAL",
  });
});

test("creates an organization and assigns OWNER to its creator", async () => {
  const tx = { organizationCreation: true };
  runInTransaction.mockImplementation((callback) => callback(tx));
  const result = await organizationService.create(input, {
    ipAddress: "127.0.0.1",
    now: NOW,
  });

  expect(organizationRepository.create).toHaveBeenCalledWith(
    {
      name: input.name,
      country: input.country,
      city: input.city,
      sector: input.sector,
      teamSize: input.teamSize,
      workspaceId: "workspace-1",
    },
    tx,
  );
  expect(membershipRepository.createOwner).toHaveBeenCalledWith(
    "user-1",
    "org-1",
    tx,
  );
  expect(workspaceRepository.createWorkspace).toHaveBeenCalledWith(
    {
      name: input.name,
      type: "ORGANIZATION",
      status: "ACTIVE",
      createdAt: NOW,
    },
    tx,
  );
  expect(workspaceRepository.createMembership).toHaveBeenCalledWith(
    {
      userId: "user-1",
      workspaceId: "workspace-1",
      role: "OWNER",
      joinedAt: NOW,
    },
    tx,
  );
  expect(workspaceRepository.createSubscription).toHaveBeenCalledWith(
    {
      workspaceId: "workspace-1",
      planCode: "TEAM_PRO",
      expectedWorkspaceType: "ORGANIZATION",
      status: "TRIAL",
      seatCount: 1,
      now: NOW,
    },
    tx,
  );
  expect(organizationRepository.createDefaultSubscription).toHaveBeenCalledWith(
    "org-1",
    tx,
  );
  expect(result).toMatchObject({
    organization: { id: "org-1", name: input.name },
    role: "OWNER",
  });
  expect(audit.record).toHaveBeenCalledWith(
    expect.objectContaining({
      action: "ORGANIZATION_CREATED",
      userId: "user-1",
      details: expect.objectContaining({
        organizationId: "org-1",
        role: "OWNER",
      }),
    }),
    tx,
  );
});

test("rejects organization creation before email verification", async () => {
  userRepository.findById.mockResolvedValue({
    id: "user-1",
    status: "PENDING_VERIFICATION",
    emailVerifiedAt: null,
  });

  await expect(organizationService.create(input)).rejects.toBeInstanceOf(
    EmailNotVerifiedError,
  );
  expect(organizationRepository.create).not.toHaveBeenCalled();
});
