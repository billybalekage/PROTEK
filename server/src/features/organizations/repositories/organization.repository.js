"use strict";

const { prisma } = require("../../../shared/infra/prisma");
const ValidationError = require("../../../shared/errors/validator.error");

const db = (tx) => tx || prisma;

const PUBLIC_SELECT = {
  id: true,
  name: true,
  country: true,
  city: true,
  sector: true,
  teamSize: true,
  rccm: true,
  taxId: true,
  address: true,
  phone: true,
  professionalEmail: true,
  logoUrl: true,
  status: true,
  kycLevel: true,
  suspensionReason: true,
  suspendedAt: true,
  deletionRequestedAt: true,
  deletionScheduledAt: true,
  reportHeader: true,
  doubleControl: true,
  createdAt: true,
  updatedAt: true,
};

const create = (data, tx) =>
  db(tx).organization.create({
    data,
    select: PUBLIC_SELECT,
  });

const findById = (id, tx) =>
  db(tx).organization.findUnique({
    where: { id },
    select: PUBLIC_SELECT,
  });

const updateStatus = (id, data, tx) =>
  db(tx).organization.update({
    where: { id },
    data,
    select: PUBLIC_SELECT,
  });

const updateSettings = (id, data, tx) =>
  db(tx).organization.update({
    where: { id },
    data,
    select: PUBLIC_SELECT,
  });

const requestDeletion = (id, now, tx) =>
  db(tx).organization.update({
    where: { id },
    data: {
      status: "DELETION_PENDING",
      deletionRequestedAt: now,
      deletionScheduledAt: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
    },
    select: PUBLIC_SELECT,
  });

const cancelDeletion = (id, status, tx) =>
  db(tx).organization.update({
    where: { id },
    data: {
      status,
      deletionRequestedAt: null,
      deletionScheduledAt: null,
    },
    select: PUBLIC_SELECT,
  });

const purgeExpired = async (now, tx) => {
  const result = await db(tx).organization.deleteMany({
    where: {
      status: "DELETION_PENDING",
      deletionScheduledAt: { lte: now },
    },
  });
  return result.count;
};

const forceDelete = (id, tx) =>
  db(tx).organization.delete({
    where: { id },
  });

const createKycDocument = (data, tx) =>
  db(tx).kycDocument.create({ data });

const findKycDocument = (id, organizationId, tx) =>
  db(tx).kycDocument.findFirst({
    where: { id, organizationId },
  });

const decideKycDocument = (id, organizationId, data, tx) =>
  db(tx).kycDocument.updateMany({
    where: { id, organizationId, status: "IN_REVIEW" },
    data,
  });

const setKycLevel = async (organizationId, kycLevel, tx) => {
  const current = await db(tx).organization.findUnique({
    where: { id: organizationId },
    select: { status: true },
  });
  return db(tx).organization.update({
    where: { id: organizationId },
    data: {
      kycLevel,
      ...(current?.status === "PENDING" && { status: "ACTIVE" }),
    },
    select: PUBLIC_SELECT,
  });
};

const createNetworkProfile = (data, tx) =>
  db(tx).organizationNetworkProfile.create({ data });

const createAppeal = (data, tx) =>
  db(tx).organizationAppeal.create({ data });

const respondAppeal = (organizationId, appealId, response, tx) =>
  db(tx).organizationAppeal.updateMany({
    where: { id: appealId, organizationId, status: "PENDING" },
    data: { status: "ANSWERED", response },
  });

const createCatalog = (data, tx) =>
  db(tx).componentCatalog.create({ data });

const upsertSubscription = async (organizationId, data, tx) => {
  const organization = await db(tx).organization.findUnique({
    where: { id: organizationId },
    select: { status: true, suspensionReason: true },
  });
  if (
    (data.status === "ACTIVE" || data.status === "TRIAL") &&
    organization?.status === "SUSPENDED" &&
    organization.suspensionReason !== "IMPAYE"
  ) {
    throw new ValidationError([
      {
        field: "status",
        message: "La réactivation par abonnement est réservée aux suspensions pour impayé.",
      },
    ]);
  }
  const subscription = await db(tx).organizationSubscription.upsert({
    where: { organizationId },
    create: { organizationId, ...data },
    update: data,
  });
  if (data.status === "ACTIVE" || data.status === "TRIAL") {
    await db(tx).organization.update({
      where: { id: organizationId },
      data: { status: "ACTIVE" },
    });
  } else if (data.status === "PAST_DUE") {
    await db(tx).organization.update({
      where: { id: organizationId },
      data: { status: "SUSPENDED", suspensionReason: "IMPAYE" },
    });
  }
  return subscription;
};

const findSubscription = (organizationId, tx) =>
  db(tx).organizationSubscription.findUnique({
    where: { organizationId },
  });

const createDefaultSubscription = (organizationId, tx) =>
  db(tx).organizationSubscription.create({
    data: { organizationId, status: "TRIAL", seatCount: 1 },
  });

const createInvoice = (data, tx) =>
  db(tx).invoice.create({ data });

const remindInvoice = (organizationId, invoiceId, now, tx) =>
  db(tx).invoice.updateMany({
    where: { id: invoiceId, organizationId, paidAt: null },
    data: { remindedAt: now },
  });

const getBillingStatus = (organizationId, tx) =>
  db(tx).organization.findUnique({
    where: { id: organizationId },
    select: {
      status: true,
      subscription: {
        select: {
          id: true,
          organizationId: true,
          status: true,
          seatCount: true,
          trialEndsAt: true,
          currentPeriodEnd: true,
          createdAt: true,
          updatedAt: true,
        },
      },
      invoices: {
        where: { paidAt: null },
        take: 100,
        orderBy: [{ dueAt: "asc" }, { id: "asc" }],
        select: {
          id: true,
          organizationId: true,
          amount: true,
          currency: true,
          dueAt: true,
          paidAt: true,
          remindedAt: true,
          createdAt: true,
        },
      },
    },
  });

module.exports = {
  create,
  findById,
  updateStatus,
  updateSettings,
  requestDeletion,
  cancelDeletion,
  purgeExpired,
  forceDelete,
  createKycDocument,
  findKycDocument,
  decideKycDocument,
  setKycLevel,
  createNetworkProfile,
  createAppeal,
  respondAppeal,
  createCatalog,
  upsertSubscription,
  findSubscription,
  createDefaultSubscription,
  createInvoice,
  remindInvoice,
  getBillingStatus,
};
