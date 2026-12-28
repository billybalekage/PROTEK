"use strict";

const asyncHandler = require("../../../shared/utils/asyncHandler");
const organizationService = require("../services/organization.service");
const policy = require("../services/organization.policy.service");
const member = require("../services/member.service");
const operations = require("../services/organization.operations.service");

const context = (req) => ({
  ipAddress: req.ip,
  userId: req.auth.userId,
});

const create = asyncHandler(async (req, res) => {
  const data = await organizationService.create(
    { userId: req.auth.userId, ...req.body },
    { ipAddress: req.ip },
  );
  res.status(201).json({ data });
});

const submitKyc = asyncHandler(async (req, res) => {
  const data = await policy.submitKyc(
    { ...req.body, organizationId: req.params.organizationId, userId: req.auth.userId },
    context(req),
  );
  res.status(201).json({ data });
});

const getOrganization = asyncHandler(async (req, res) => {
  const data = await operations.getOrganization({
    organizationId: req.params.organizationId,
    userId: req.auth.userId,
  });
  res.json({ data });
});

const decideKyc = asyncHandler(async (req, res) => {
  const data = await policy.decideKyc(
    {
      ...req.body,
      organizationId: req.params.organizationId,
      userId: req.auth.userId,
    },
    context(req),
  );
  res.json({ data });
});

const suspend = asyncHandler(async (req, res) => {
  const data = await policy.suspend(
    { ...req.body, organizationId: req.params.organizationId, userId: req.auth.userId },
    context(req),
  );
  res.json({ data });
});

const reactivate = asyncHandler(async (req, res) => {
  const data = await policy.reactivate(
    { organizationId: req.params.organizationId, userId: req.auth.userId },
    context(req),
  );
  res.json({ data });
});

const contestSuspension = asyncHandler(async (req, res) => {
  const data = await policy.contestSuspension(
    { ...req.body, organizationId: req.params.organizationId, userId: req.auth.userId },
    context(req),
  );
  res.status(201).json({ data });
});

const respondAppeal = asyncHandler(async (req, res) => {
  const data = await policy.respondAppeal(
    { ...req.body, organizationId: req.params.organizationId, userId: req.auth.userId },
    context(req),
  );
  res.json({ data });
});

const requestDeletionCode = asyncHandler(async (req, res) => {
  const data = await policy.requestDeletionCode(
    { userId: req.auth.userId },
    context(req),
  );
  res.json({ data: { status: data.issued ? "CODE_SENT" : data.reason } });
});

const requestDeletion = asyncHandler(async (req, res) => {
  const data = await policy.requestDeletion(
    { ...req.body, organizationId: req.params.organizationId, userId: req.auth.userId },
    context(req),
  );
  res.json({ data });
});

const cancelDeletion = asyncHandler(async (req, res) => {
  const data = await policy.cancelDeletion(
    { organizationId: req.params.organizationId, userId: req.auth.userId },
    context(req),
  );
  res.json({ data });
});

const purgeExpired = asyncHandler(async (req, res) => {
  const data = await policy.purgeExpired(
    { userId: req.auth.userId },
    context(req),
  );
  res.json({ data });
});

const forceDelete = asyncHandler(async (req, res) => {
  const data = await policy.forceDelete(
    { ...req.body, organizationId: req.params.organizationId, userId: req.auth.userId },
    context(req),
  );
  res.json({ data });
});

const invite = asyncHandler(async (req, res) => {
  const data = await member.invite(
    { ...req.body, organizationId: req.params.organizationId, userId: req.auth.userId },
    context(req),
  );
  res.status(201).json({ data });
});

const acceptInvitation = asyncHandler(async (req, res) => {
  const data = await member.accept(
    { ...req.body, organizationId: req.params.organizationId, userId: req.auth.userId },
    context(req),
  );
  res.json({ data });
});

const changeRole = asyncHandler(async (req, res) => {
  const data = await member.changeRole(
    { ...req.body, organizationId: req.params.organizationId, userId: req.auth.userId, memberId: req.params.memberId },
    context(req),
  );
  res.json({ data });
});

const removeMember = asyncHandler(async (req, res) => {
  const data = await member.remove(
    { organizationId: req.params.organizationId, userId: req.auth.userId, memberId: req.params.memberId },
    context(req),
  );
  res.json({ data });
});

const blockMember = asyncHandler(async (req, res) => {
  const data = await member.block(
    { ...req.body, organizationId: req.params.organizationId, userId: req.auth.userId, memberId: req.params.memberId },
    context(req),
  );
  res.json({ data });
});

const reassignProjects = asyncHandler(async (req, res) => {
  const data = await member.reassignProjects(
    {
      ...req.body,
      organizationId: req.params.organizationId,
      workspaceId: req.workspace.id,
      userId: req.auth.userId,
      memberId: req.params.memberId,
    },
    context(req),
  );
  res.json({ data });
});

const transferOwner = asyncHandler(async (req, res) => {
  const data = await member.transferOwner(
    { ...req.body, organizationId: req.params.organizationId, userId: req.auth.userId },
    context(req),
  );
  res.json({ data });
});

const adminTransferOwner = asyncHandler(async (req, res) => {
  const data = await member.adminTransferOwner(
    { ...req.body, organizationId: req.params.organizationId, userId: req.auth.userId },
    context(req),
  );
  res.json({ data });
});

const updateSettings = asyncHandler(async (req, res) => {
  const data = await operations.updateSettings(
    { ...req.body, organizationId: req.params.organizationId, userId: req.auth.userId },
    context(req),
  );
  res.json({ data });
});

const createNetworkProfile = asyncHandler(async (req, res) => {
  const data = await operations.createNetworkProfile(
    { ...req.body, organizationId: req.params.organizationId, userId: req.auth.userId },
    context(req),
  );
  res.status(201).json({ data });
});

const createCatalog = asyncHandler(async (req, res) => {
  const data = await operations.createCatalog(
    { ...req.body, organizationId: req.params.organizationId, userId: req.auth.userId },
    context(req),
  );
  res.status(201).json({ data });
});

const changeValidation = asyncHandler(async (req, res) => {
  const data = await operations.changeValidation(
    {
      ...req.body,
      organizationId: req.params.organizationId,
      workspaceId: req.workspace.id,
      userId: req.auth.userId,
      projectId: req.params.projectId,
    },
    context(req),
  );
  res.json({ data });
});

const updateSubscription = asyncHandler(async (req, res) => {
  const data = await operations.updateSubscription(
    { ...req.body, organizationId: req.params.organizationId, userId: req.auth.userId },
    context(req),
  );
  res.json({ data });
});

const createInvoice = asyncHandler(async (req, res) => {
  const data = await operations.createInvoice(
    { ...req.body, organizationId: req.params.organizationId, userId: req.auth.userId },
    context(req),
  );
  res.status(201).json({ data });
});

const remindInvoice = asyncHandler(async (req, res) => {
  const data = await operations.remindInvoice(
    { organizationId: req.params.organizationId, userId: req.auth.userId, invoiceId: req.params.invoiceId },
    context(req),
  );
  res.json({ data });
});

const getBillingStatus = asyncHandler(async (req, res) => {
  const data = await operations.getBillingStatus({
    organizationId: req.params.organizationId,
    userId: req.auth.userId,
  });
  res.json({ data });
});

module.exports = {
  create,
  getOrganization,
  submitKyc,
  decideKyc,
  suspend,
  reactivate,
  contestSuspension,
  respondAppeal,
  requestDeletionCode,
  requestDeletion,
  cancelDeletion,
  purgeExpired,
  forceDelete,
  invite,
  acceptInvitation,
  changeRole,
  removeMember,
  blockMember,
  reassignProjects,
  transferOwner,
  adminTransferOwner,
  updateSettings,
  createNetworkProfile,
  createCatalog,
  changeValidation,
  updateSubscription,
  createInvoice,
  remindInvoice,
  getBillingStatus,
};
