"use strict";

const asyncHandler = require("../../../shared/utils/asyncHandler");
const projectService = require("../services/project.service");

const create = asyncHandler(async (req, res) => {
  const project = await projectService.create({
    ...req.body,
    workspaceId: req.workspace.id,
    userId: req.auth.userId,
    organizationId: req.workspace.organization?.id ?? null,
  });
  res.status(201).json({ data: project });
});

const list = asyncHandler(async (req, res) => {
  const projects = await projectService.list(req.workspace.id);
  res.json({ data: projects });
});

module.exports = { create, list };
