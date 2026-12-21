"use strict";

const { runInTransaction } = require("../../../shared/infra/prisma");
const audit = require("../../../shared/audit/audit.service");
const { ForbiddenError } = require("../../../shared/errors/auth.error");
const { NotFoundError } = require("../../../shared/errors/http.errors");
const ValidationError = require("../../../shared/errors/validator.error");
const membershipRepository = require("../repositories/membership.repository");
const organizationRepository = require("../repositories/organization.repository");
const projectRepository = require("../repositories/project.repository");

const assertCanManage = async (organizationId, userId) => {
  const membership = await membershipRepository.findByUserAndOrg(
    userId,
    organizationId,
  );
  if (!membership || !["OWNER", "ORG_ADMIN"].includes(membership.role)) {
    throw new ForbiddenError("Droits de gestion requis.");
  }
};

async function getOrganization({ organizationId, userId }) {
  const membership = await membershipRepository.findByUserAndOrg(
    userId,
    organizationId,
  );
  if (!membership) throw new ForbiddenError("Vous n'êtes pas membre.");
  const organization = await organizationRepository.findById(organizationId);
  if (!organization) throw new NotFoundError("Organisation introuvable.");
  return { ...organization, role: membership.role };
};

async function record(action, userId, organizationId, ipAddress, details = {}) {
  return audit.record({
    action,
    userId,
    organizationId,
    ipAddress,
    details: { organizationId, ...details },
  });
};

async function record(action, userId, organizationId, ipAddress, details = {}) {
  return audit.record({
    action,
    userId,
    organizationId,
    ipAddress,
    details: { organizationId, ...details },
  });
}

async function updateSettings({ organizationId, userId, ...data }, { ipAddress } = {}) {
  await assertCanManage(organizationId, userId);
  const organization = await organizationRepository.updateSettings(
    organizationId,
    data,
  );
  await record("ORGANIZATION_SETTINGS_UPDATED", userId, organizationId, ipAddress);
  return organization;
};

const createNetworkProfile = async (
  { organizationId, userId, name, voltageRanges, cutoffs },
  { ipAddress } = {},
) => {
  await assertCanManage(organizationId, userId);
  const profile = await organizationRepository.createNetworkProfile({
    organizationId,
    name,
    voltageRanges,
    cutoffs,
  });
  await record(
    "NETWORK_PROFILE_CREATED",
    userId,
    organizationId,
    ipAddress,
    { profileId: profile.id },
  );
  return profile;
};

const createCatalog = async (
  {
    organizationId,
    userId,
    componentType,
    reference,
    technicalData,
  },
  { ipAddress } = {},
) => {
  await assertCanManage(organizationId, userId);
  const catalog = await organizationRepository.createCatalog({
    organizationId,
    componentType,
    reference,
    technicalData,
    isCustom: true,
  });
  await record("CATALOG_ITEM_CREATED", userId, organizationId, ipAddress, {
    catalogId: catalog.id,
    reference,
  });
  return catalog;
};

const changeValidation = async (
  { organizationId, userId, projectId, status, reason },
  { ipAddress, now = new Date() } = {},
) => {
  const membership = await membershipRepository.findByUserAndOrg(
    userId,
    organizationId,
  );
  if (
    !membership ||
    !["OWNER", "ORG_ADMIN", "ING_ELECTRICIAN"].includes(membership.role)
  ) {
    throw new ForbiddenError("Droits de validation requis.");
  }
  const organization = await organizationRepository.findById(organizationId);
  if (!organization) throw new NotFoundError("Organisation introuvable.");
  if (
    organization.status === "SUSPENDED" ||
    organization.status === "DELETION_PENDING"
  ) {
    throw new ForbiddenError("Organisation en lecture seule.");
  }
  if (
    organization.doubleControl &&
    status === "VALIDATED" &&
    membership.role !== "ORG_ADMIN"
  ) {
    throw new ForbiddenError("Une double validation est requise.");
  }

  await runInTransaction(async (tx) => {
    const updated = await projectRepository.updateValidation(
      organizationId,
      projectId,
      {
        validationStatus: status,
        validatedAt: status === "VALIDATED" ? now : null,
        validatedById: status === "VALIDATED" ? userId : null,
      },
      tx,
    );
    if (updated.count !== 1) throw new NotFoundError("Projet introuvable.");
    await projectRepository.createValidationEvent(
      {
        projectId,
        status,
        actorId: userId,
        reason,
      },
      tx,
    );
  });
  await record("PROJECT_VALIDATION_CHANGED", userId, organizationId, ipAddress, {
    projectId,
    status,
    reason,
  });
  return { projectId, status };
};

const updateSubscription = async (
  { organizationId, userId, status, seatCount, trialEndsAt, currentPeriodEnd },
  { ipAddress } = {},
) => {
  await assertCanManage(organizationId, userId);
  if (seatCount < 1) {
    throw new ValidationError([
      { field: "seatCount", message: "Au moins un siège est requis." },
    ]);
  }
  const subscription = await organizationRepository.upsertSubscription(
    organizationId,
    {
      status,
      seatCount,
      trialEndsAt: trialEndsAt ? new Date(trialEndsAt) : null,
      currentPeriodEnd: currentPeriodEnd ? new Date(currentPeriodEnd) : null,
    },
  );
  await record("SUBSCRIPTION_UPDATED", userId, organizationId, ipAddress, {
    status,
    seatCount,
  });
  return subscription;
};

const createInvoice = async (
  { organizationId, userId, amount, currency, dueAt },
  { ipAddress } = {},
) => {
  await assertCanManage(organizationId, userId);
  const invoice = await organizationRepository.createInvoice({
    organizationId,
    amount,
    currency,
    dueAt: new Date(dueAt),
  });
  await record("INVOICE_CREATED", userId, organizationId, ipAddress, {
    invoiceId: invoice.id,
    amount,
  });
  return invoice;
};

const remindInvoice = async (
  { organizationId, userId, invoiceId },
  { ipAddress, now = new Date() } = {},
) => {
  await assertCanManage(organizationId, userId);
  const result = await organizationRepository.remindInvoice(
    organizationId,
    invoiceId,
    now,
  );
  if (result.count !== 1) throw new NotFoundError("Facture introuvable.");
  await record("INVOICE_REMINDER_SENT", userId, organizationId, ipAddress, {
    invoiceId,
  });
  return { reminded: true };
};

const getBillingStatus = async ({ organizationId, userId }) => {
  await assertCanManage(organizationId, userId);
  const status = await organizationRepository.getBillingStatus(organizationId);
  if (!status) throw new NotFoundError("Organisation introuvable.");
  return status;
};

module.exports = {
  getOrganization,
  updateSettings,
  createNetworkProfile,
  createCatalog,
  changeValidation,
  updateSubscription,
  createInvoice,
  remindInvoice,
  getBillingStatus,
};
