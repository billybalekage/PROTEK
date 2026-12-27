const { prisma } = require("../../../shared/infra/prisma");

const db = (tx) => tx || prisma;

const reassignToUser = (
  organizationId,
  projectId,
  memberId,
  userId,
  tx,
) =>
  db(tx).project.updateMany({
    where: { id: projectId, organizationId, userId: memberId },
    data: { userId },
  });

const findValidationById = (organizationId, projectId, tx) =>
  db(tx).project.findFirst({
    where: { id: projectId, organizationId },
    select: {
      validationStatus: true,
      userId: true,
      validatedById: true,
    },
  });

const updateValidation = (
  organizationId,
  projectId,
  currentStatus,
  data,
  tx,
) =>
  db(tx).project.updateMany({
    where: {
      id: projectId,
      organizationId,
      validationStatus: currentStatus,
    },
    data,
  });

const createValidationEvent = (data, tx) =>
  db(tx).projectValidationEvent.create({ data });

module.exports = {
  reassignToUser,
  findValidationById,
  updateValidation,
  createValidationEvent,
};
