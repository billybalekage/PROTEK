const { prisma } = require("../../../shared/infra/prisma");

const db = (tx) => tx || prisma;

const reassignToUser = (organizationId, projectId, userId, tx) =>
  db(tx).project.updateMany({
    where: { id: projectId, organizationId },
    data: { userId },
  });

const updateValidation = (organizationId, projectId, data, tx) =>
  db(tx).project.updateMany({
    where: { id: projectId, organizationId },
    data,
  });

const createValidationEvent = (data, tx) =>
  db(tx).projectValidationEvent.create({ data });

module.exports = {
  reassignToUser,
  updateValidation,
  createValidationEvent,
};
