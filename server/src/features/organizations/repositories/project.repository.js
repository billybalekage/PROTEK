const { prisma } = require("../../../shared/infra/prisma");
const { BadRequestError } = require("../../../shared/errors/http.errors");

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

const listByWorkspace = async (
  workspaceId,
  { limit = 20, cursor } = {},
  tx,
) => {
  if (cursor) {
    const cursorProject = await db(tx).project.findFirst({
      where: { id: cursor, workspaceId },
      select: { id: true },
    });
    if (!cursorProject) {
      throw new BadRequestError("Le curseur de projet est invalide.");
    }
  }

  return db(tx).project.findMany({
    where: { workspaceId },
    ...(cursor && { cursor: { id: cursor }, skip: 1 }),
    take: limit + 1,
    orderBy: [{ updatedAt: "desc" }, { id: "desc" }],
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
};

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
