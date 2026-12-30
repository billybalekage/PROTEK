"use strict";

const { runInSerializableTransaction } = require("../../../shared/infra/prisma");
const projectRepository = require("../../organizations/repositories/project.repository");
const entitlementsService = require("../../workspaces/services/entitlements.service");

const create = async ({
  workspaceId,
  userId,
  organizationId,
  name,
  description,
  type,
}) =>
  runInSerializableTransaction(async (tx) => {
    const currentCount = await projectRepository.countByWorkspace(
      workspaceId,
      tx,
    );
    await entitlementsService.assertWithinLimit(
      workspaceId,
      "max_projects",
      currentCount,
      { tx },
    );
    return projectRepository.create(
      {
        workspaceId,
        userId,
        organizationId,
        name,
        description,
        type,
      },
      tx,
    );
  });

const list = (workspaceId, pagination) =>
  projectRepository.listByWorkspace(workspaceId, pagination);

module.exports = { create, list };
