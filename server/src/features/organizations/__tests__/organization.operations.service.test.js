"use strict";

jest.mock("../../../shared/infra/prisma", () => ({
  runInTransaction: jest.fn((callback) => callback({})),
}));
jest.mock("../../../shared/audit/audit.service");
jest.mock("../repositories/membership.repository");
jest.mock("../repositories/organization.repository");
jest.mock("../repositories/project.repository");

const membershipRepository = require("../repositories/membership.repository");
const organizationRepository = require("../repositories/organization.repository");
const projectRepository = require("../repositories/project.repository");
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
      userId: "user-1",
      projectId: "project-1",
      status: "VALIDATED",
    },
    { ipAddress: "127.0.0.1", now: new Date("2026-12-21T08:00:00Z") },
  );

  expect(projectRepository.updateValidation).toHaveBeenCalledWith(
    "org-1",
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
