const { runInTransaction } = require("../../../shared/infra/prisma");
const audit = require("../../../shared/audit/audit.service");
const {
  ForbiddenError,
  TokenInvalidError,
} = require("../../../shared/errors/auth.error");
const { NotFoundError } = require("../../../shared/errors/http.errors");
const ValidationError = require("../../../shared/errors/validator.error");
const userRepository = require("../../auth/repositories/user.repository");
const accountService = require("../../auth/services/account.service");
const otpService = require("../../auth/services/otp.service");
const authMailer = require("../../auth/services/authMailer.service");
const { saveEncryptedFile } = require("../../../shared/infra/secureFileStorage");
const organizationRepository = require("../repositories/organization.repository");
const membershipRepository = require("../repositories/membership.repository");

const assertOwner = async (organizationId, userId) => {
  const membership = await membershipRepository.findByUserAndOrg(
    userId,
    organizationId,
  );
  if (!membership || membership.role !== "OWNER") {
    throw new ForbiddenError("Seul le Propriétaire peut effectuer cette action.");
  }
};

const record = (action, userId, organizationId, ipAddress, details = {}, tx) =>
  audit.record({
    action,
    userId,
    organizationId,
    ipAddress,
    details: { organizationId, ...details },
  }, tx);

const submitKyc = async (
  { organizationId, userId, type, encryptedFile },
  { ipAddress, now = new Date() } = {},
) => {
  await assertOwner(organizationId, userId);
  const storageKey = await saveEncryptedFile(encryptedFile);
  const document = await runInTransaction(async (tx) => {
    const created = await organizationRepository.createKycDocument({
      organizationId,
      type,
      storageKey,
      status: "IN_REVIEW",
      submittedAt: now,
    }, tx);
    await record(
      "KYC_SUBMITTED",
      userId,
      organizationId,
      ipAddress,
      { documentId: created.id, type },
      tx,
    );
    return created;
  });
  return document;
};

const decideKyc = async (
  {
    organizationId,
    documentId,
    userId,
    status,
    rejectionReason,
  },
  { ipAddress, now = new Date() } = {},
) => {
  const document = await organizationRepository.findKycDocument(
    documentId,
    organizationId,
  );
  if (!document) throw new NotFoundError("Document KYC introuvable.");
  if (document.status !== "IN_REVIEW") {
    throw new ForbiddenError("Cette décision KYC a déjà été enregistrée.");
  }

  const data = {
    status,
    reviewerId: userId,
    reviewedAt: now,
    rejectionReason: status === "REJECTED" ? rejectionReason : null,
  };
  const updated = await runInTransaction(async (tx) => {
    const decided = await organizationRepository.decideKycDocument(
      documentId,
      organizationId,
      data,
      tx,
    );
    if (decided.count !== 1) {
      throw new ForbiddenError("Cette décision KYC a déjà été enregistrée.");
    }
    if (status === "APPROVED") {
      await organizationRepository.setKycLevel(organizationId, 1, tx);
    }
    await record(
      "KYC_DECISION",
      userId,
      organizationId,
      ipAddress,
      { documentId, status, rejectionReason },
      tx,
    );
    return decided;
  });
  return updated;
};

const suspend = async (
  { organizationId, userId, reason },
  { ipAddress, now = new Date() } = {},
) => {
  const organization = await runInTransaction(async (tx) => {
    const updated = await organizationRepository.updateStatus(
      organizationId,
      {
        status: "SUSPENDED",
        suspensionReason: reason,
        suspendedAt: now,
      },
      tx,
    );
    await record(
      "ORGANIZATION_SUSPENDED",
      userId,
      organizationId,
      ipAddress,
      { reason },
      tx,
    );
    return updated;
  });
  return organization;
};

const reactivate = async (
  { organizationId, userId },
  { ipAddress, now = new Date() } = {},
) => {
  const organization = await runInTransaction(async (tx) => {
    const updated = await organizationRepository.updateStatus(
      organizationId,
      {
        status: "ACTIVE",
        suspensionReason: null,
        suspendedAt: null,
      },
      tx,
    );
    await record(
      "ORGANIZATION_REACTIVATED",
      userId,
      organizationId,
      ipAddress,
      { reactivatedAt: now.toISOString() },
      tx,
    );
    return updated;
  });
  return organization;
};

const contestSuspension = async (
  { organizationId, userId, reason },
  { ipAddress } = {},
) => {
  await assertOwner(organizationId, userId);
  const appeal = await organizationRepository.createAppeal({
    organizationId,
    reason,
  });
  await record("ORGANIZATION_SUSPENSION_CONTESTED", userId, organizationId, ipAddress, {
    appealId: appeal.id,
  });
  return appeal;
};

const respondAppeal = async (
  { organizationId, userId, appealId, response },
  { ipAddress } = {},
) => {
  const result = await organizationRepository.respondAppeal(
    organizationId,
    appealId,
    response,
  );
  if (result.count !== 1) throw new NotFoundError("Recours introuvable.");
  await record("ORGANIZATION_APPEAL_ANSWERED", userId, organizationId, ipAddress, {
    appealId,
  });
  return { answered: true };
};

const requestDeletionCode = async (
  { userId },
  { now = new Date() } = {},
) => {
  const user = await userRepository.findAuthById(userId);
  if (!user) throw new TokenInvalidError();
  const result = await otpService.issue({
    userId,
    purpose: "ORG_DELETION",
    now,
  });
  if (result.issued) {
    await authMailer.sendTwoFactorCode(
      user,
      { code: result.code, disabling: true },
    );
  }
  return result;
};

const requestDeletion = async (
  {
    organizationId,
    userId,
    currentPassword,
    organizationName,
    twoFactorCode,
  },
  { ipAddress, now = new Date() } = {},
) => {
  await assertOwner(organizationId, userId);
  const organization = await organizationRepository.findById(organizationId);
  if (!organization) throw new NotFoundError("Organisation introuvable.");
  if (organization.name !== organizationName) {
    throw new ValidationError([
      {
        field: "organizationName",
        message: "Le nom de l'entreprise ne correspond pas.",
      },
    ]);
  }

  const user = await userRepository.findAuthById(userId);
  if (!user) throw new TokenInvalidError();
  await accountService.assertCurrentPassword(
    user,
    currentPassword,
    { ipAddress, now },
  );

  if (!twoFactorCode) {
    throw new ValidationError([
      { field: "twoFactorCode", message: "Code 2FA requis." },
    ]);
  }
  const otp = await otpService.verifyCode({
    userId,
    purpose: "ORG_DELETION",
    code: twoFactorCode,
    now,
  });
  await otpService.consumeCode(otp.id, now);

  const updated = await runInTransaction(async (tx) => {
    const requested = await organizationRepository.requestDeletion(
      organizationId,
      now,
      tx,
    );
    await record(
      "ORGANIZATION_DELETION_REQUESTED",
      userId,
      organizationId,
      ipAddress,
      {},
      tx,
    );
    return requested;
  });
  return updated;
};

const cancelDeletion = async (
  { organizationId, userId },
  { ipAddress } = {},
) => {
  await assertOwner(organizationId, userId);
  const existing = await organizationRepository.findById(organizationId);
  if (!existing) throw new NotFoundError("Organisation introuvable.");
  if (existing.status !== "DELETION_PENDING") {
    throw new ForbiddenError("Aucune suppression en attente.");
  }
  const restoredStatus = existing.suspendedAt
    ? "SUSPENDED"
    : existing.kycLevel > 0
      ? "ACTIVE"
      : "PENDING";
  const organization = await runInTransaction(async (tx) => {
    const restored = await organizationRepository.cancelDeletion(
      organizationId,
      restoredStatus,
      tx,
    );
    await record(
      "ORGANIZATION_DELETION_CANCELLED",
      userId,
      organizationId,
      ipAddress,
      {},
      tx,
    );
    return restored;
  });
  return organization;
};

const purgeExpired = async (
  { userId },
  { ipAddress, now = new Date() } = {},
) => {
  const count = await organizationRepository.purgeExpired(now);
  await record("ORGANIZATION_PURGED", userId, null, ipAddress, {
    count,
    purgedAt: now.toISOString(),
  });
  return { count };
};

const forceDelete = async (
  { organizationId, userId, reason },
  { ipAddress, now = new Date() } = {},
) => {
  const organization = await organizationRepository.findById(organizationId);
  if (!organization) throw new NotFoundError("Organisation introuvable.");
  await record(
    "ORGANIZATION_FORCE_DELETED",
    userId,
    organizationId,
    ipAddress,
    { reason, deletedAt: now.toISOString() },
  );
  await organizationRepository.forceDelete(organizationId);
  return { deleted: true };
};

module.exports = {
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
};
