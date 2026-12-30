"use strict";

jest.mock("../../../shared/infra/prisma", () => ({
  runInSerializableTransaction: jest.fn((callback) => callback({})),
}));
jest.mock("../../organizations/repositories/project.repository");
jest.mock("../../workspaces/services/entitlements.service");

const projectRepository = require("../../organizations/repositories/project.repository");
const entitlementsService = require("../../workspaces/services/entitlements.service");
const service = require("./project.service");
const { ForbiddenError } = require("../../../shared/errors/auth.error");

const input = {
  workspaceId: "workspace-1",
  userId: "user-1",
  organizationId: null,
  name: "Maison",
  description: "Installation",
  type: "RESIDENTIAL",
};

beforeEach(() => {
  jest.clearAllMocks();
  projectRepository.countByWorkspace.mockResolvedValue(0);
  projectRepository.create.mockResolvedValue({ id: "project-1" });
  entitlementsService.assertWithinLimit.mockResolvedValue(undefined);
});

test("checks max_projects and creates in the same serializable transaction", async () => {
  projectRepository.countByWorkspace.mockResolvedValue(2);

  await service.create(input);

  expect(entitlementsService.assertWithinLimit).toHaveBeenCalledWith(
    "workspace-1",
    "max_projects",
    2,
    { tx: {} },
  );
  expect(projectRepository.create).toHaveBeenCalledWith(input, {});
});

test("does not create a project when its workspace has reached the quota", async () => {
  projectRepository.countByWorkspace.mockResolvedValue(3);
  entitlementsService.assertWithinLimit.mockRejectedValue(
    new ForbiddenError("Limite max_projects atteinte (3)."),
  );

  await expect(service.create(input)).rejects.toBeInstanceOf(ForbiddenError);
  expect(projectRepository.create).not.toHaveBeenCalled();
});

test("keeps over-quota projects listable while blocking another creation", async () => {
  const retainedProjects = Array.from({ length: 10 }, (_, index) => ({
    id: `project-${index + 1}`,
  }));
  projectRepository.countByWorkspace.mockResolvedValue(10);
  entitlementsService.assertWithinLimit.mockRejectedValue(
    new ForbiddenError("Limite max_projects atteinte (3)."),
  );
  projectRepository.listByWorkspace.mockResolvedValue(retainedProjects);

  await expect(service.create(input)).rejects.toBeInstanceOf(ForbiddenError);
  await expect(service.list("workspace-1")).resolves.toEqual(retainedProjects);

  expect(projectRepository.create).not.toHaveBeenCalled();
  expect(projectRepository.listByWorkspace).toHaveBeenCalledWith(
    "workspace-1",
    undefined,
  );
});

test("lists projects only for the active workspace", async () => {
  projectRepository.listByWorkspace.mockResolvedValue([]);

  await expect(service.list("workspace-1")).resolves.toEqual([]);

  expect(projectRepository.listByWorkspace).toHaveBeenCalledWith(
    "workspace-1",
    undefined,
  );
});
