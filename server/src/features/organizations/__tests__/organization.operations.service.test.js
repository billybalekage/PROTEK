"use strict";

jest.mock("../../../shared/infra/prisma", () => ({
  runInTransaction: jest.fn((callback) => callback({})),
}));
jest.mock("../../../shared/audit/audit.service");
jest.mock("../repositories/membership.repository");
jest.mock("../repositories/organization.repository");
jest.mock("../repositories/project.repository");
jest.mock("../../workspaces/services/entitlements.service");

const membershipRepository = require("../repositories/membership.repository");
const organizationRepository = require("../repositories/organization.repository");
const projectRepository = require("../repositories/project.repository");
const entitlementsService = require("../../workspaces/services/entitlements.service");
const service = require("../services/organization.operations.service");

beforeEach(() => {
  jest.clearAllMocks();
  membershipRepository.findByUserAndOrg.mockResolvedValue({
    organizationId: "org-1",
    role: "ING_ELECTRICIAN",
  });
  organizationRepository.findById.mockResolvedValue({
    id: "org-1",
    status: "ACTIVE",
    doubleControl: false,
  });
  projectRepository.updateValidation.mockResolvedValue({ count: 1 });
  projectRepository.findValidationById.mockResolvedValue({
    validationStatus: "PENDING_REVIEW",
    userId: "creator-1",
    validatedById: null,
  });
  projectRepository.createValidationEvent.mockResolvedValue({ id: "event-1" });
  entitlementsService.getWorkspaceEntitlements.mockResolvedValue({
    subscriptionUsable: true,
    usage: { projects: { used: 2, limit: 3 } },
  });
});

test("returns organization status and current role to a member", async () => {
  const result = await service.getOrganization({
    organizationId: "org-1",
    userId: "user-1",
  });

  expect(result).toMatchObject({
    id: "org-1",
    status: "ACTIVE",
    role: "ING_ELECTRICIAN",
  });
});

test("records a project validation change in the organization", async () => {
  const result = await service.changeValidation(
    {
      organizationId: "org-1",
      workspaceId: "workspace-1",
      userId: "user-1",
      projectId: "project-1",
      status: "VALIDATED",
    },
    { ipAddress: "127.0.0.1", now: new Date("2026-12-21T08:00:00Z") },
  );

  expect(projectRepository.updateValidation).toHaveBeenCalledWith(
    "workspace-1",
    "project-1",
    "PENDING_REVIEW",
    expect.objectContaining({
      validationStatus: "VALIDATED",
      validatedById: "user-1",
    }),
    {},
  );
  expect(projectRepository.createValidationEvent).toHaveBeenCalledWith(
    expect.objectContaining({
      projectId: "project-1",
      status: "VALIDATED",
      actorId: "user-1",
    }),
    {},
  );
  expect(result).toEqual({ projectId: "project-1", status: "VALIDATED" });
});

test("keeps project validation read-only when the workspace is past its plan limit", async () => {
  entitlementsService.getWorkspaceEntitlements.mockResolvedValue({
    subscriptionUsable: true,
    usage: { projects: { used: 10, limit: 3 } },
  });

  await expect(
    service.changeValidation({
      organizationId: "org-1",
      workspaceId: "workspace-1",
      userId: "user-1",
      projectId: "project-1",
      status: "VALIDATED",
    }),
  ).rejects.toMatchObject({ statusCode: 403 });

  expect(projectRepository.updateValidation).not.toHaveBeenCalled();
  expect(projectRepository.createValidationEvent).not.toHaveBeenCalled();
});
