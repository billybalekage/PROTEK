"use strict";

jest.mock("../../../shared/infra/prisma", () => ({ prisma: {} }));

const projectRepository = require("./project.repository");

test("counts and creates projects scoped to the workspace", async () => {
  const tx = {
    project: {
      count: jest.fn().mockResolvedValue(2),
      create: jest.fn().mockResolvedValue({ id: "project-1" }),
    },
  };
  const data = {
    workspaceId: "workspace-1",
    userId: "user-1",
    organizationId: null,
    name: "Maison",
    type: "RESIDENTIAL",
  };

  await projectRepository.countByWorkspace("workspace-1", tx);
  await projectRepository.create(data, tx);

  expect(tx.project.count).toHaveBeenCalledWith({
    where: { workspaceId: "workspace-1" },
  });
  expect(tx.project.create).toHaveBeenCalledWith({
    data,
    select: {
      id: true,
      workspaceId: true,
      userId: true,
      organizationId: true,
      name: true,
      description: true,
      type: true,
      status: true,
      createdAt: true,
    },
  });
});

test("lists only the requested workspace's projects", async () => {
  const tx = {
    project: {
      findMany: jest.fn().mockResolvedValue([]),
    },
  };

  await projectRepository.listByWorkspace("workspace-1", tx);

  expect(tx.project.findMany).toHaveBeenCalledWith({
    where: { workspaceId: "workspace-1" },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      workspaceId: true,
      name: true,
      description: true,
      version: true,
      type: true,
      status: true,
      updatedAt: true,
    },
  });
});

test("reassigns only projects in the resolved workspace", async () => {
  const tx = {
    project: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
  };

  await projectRepository.reassignToUser(
    "workspace-1",
    "project-1",
    "member-1",
    "member-2",
    tx,
  );

  expect(tx.project.updateMany).toHaveBeenCalledWith({
    where: {
      id: "project-1",
      workspaceId: "workspace-1",
      userId: "member-1",
    },
    data: { userId: "member-2" },
  });
});

test("reads and updates validation only within the resolved workspace", async () => {
  const tx = {
    project: {
      findFirst: jest.fn().mockResolvedValue({ validationStatus: "DRAFT" }),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
  };

  await projectRepository.findValidationById(
    "workspace-1",
    "project-1",
    tx,
  );
  await projectRepository.updateValidation(
    "workspace-1",
    "project-1",
    "DRAFT",
    { validationStatus: "PENDING_REVIEW" },
    tx,
  );

  expect(tx.project.findFirst).toHaveBeenCalledWith(
    expect.objectContaining({
      where: { id: "project-1", workspaceId: "workspace-1" },
    }),
  );
  expect(tx.project.updateMany).toHaveBeenCalledWith({
    where: {
      id: "project-1",
      workspaceId: "workspace-1",
      validationStatus: "DRAFT",
    },
    data: { validationStatus: "PENDING_REVIEW" },
  });
});
