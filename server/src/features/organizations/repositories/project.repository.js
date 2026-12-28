const { prisma } = require("../../../shared/infra/prisma");

const db = (tx) => tx || prisma;

const countByWorkspace = (workspaceId, tx) =>
  db(tx).project.count({ where: { workspaceId } });

const create = (data, tx) =>
  db(tx).project.create({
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

const listByWorkspace = (workspaceId, tx) =>
  db(tx).project.findMany({
    where: { workspaceId },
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

const reassignToUser = (
  workspaceId,
  projectId,
  memberId,
  userId,
  tx,
) =>
  db(tx).project.updateMany({
    where: { id: projectId, workspaceId, userId: memberId },
    data: { userId },
  });

const findValidationById = (workspaceId, projectId, tx) =>
  db(tx).project.findFirst({
    where: { id: projectId, workspaceId },
    select: {
      validationStatus: true,
      userId: true,
      validatedById: true,
    },
  });

const updateValidation = (
  workspaceId,
  projectId,
  currentStatus,
  data,
  tx,
) =>
  db(tx).project.updateMany({
    where: {
      id: projectId,
      workspaceId,
      validationStatus: currentStatus,
    },
    data,
  });

const createValidationEvent = (data, tx) =>
  db(tx).projectValidationEvent.create({ data });

module.exports = {
  countByWorkspace,
  create,
  listByWorkspace,
  reassignToUser,
  findValidationById,
  updateValidation,
  createValidationEvent,
};
