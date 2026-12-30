"use strict";

const asyncHandler = require("../../../shared/utils/asyncHandler");
const {
  parseCursorPagination,
  splitCursorPage,
} = require("../../../shared/utils/cursor-pagination");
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
  const pagination = parseCursorPagination(req.query);
  const page = splitCursorPage(
    await projectService.list(req.workspace.id, pagination),
    pagination.limit,
  );
  if (page.nextCursor) res.set("X-Next-Cursor", page.nextCursor);
  res.json({ data: page.items });
});

module.exports = { create, list };
