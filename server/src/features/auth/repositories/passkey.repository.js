"use strict";

const { prisma } = require("../../../shared/infra/prisma");

const db = (tx) => tx || prisma;

const listByUser = (userId, tx) =>
  db(tx).passkeyCredential.findMany({
    where: { userId },
    take: 100,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      credentialId: true,
      publicKey: true,
      counter: true,
      transports: true,
      deviceName: true,
      createdAt: true,
      lastUsedAt: true,
    },
  });

const listSummaryByUser = (userId, tx) =>
  db(tx).passkeyCredential.findMany({
    where: { userId },
    take: 100,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true, deviceName: true, createdAt: true, lastUsedAt: true },
  });

const findByCredentialId = (credentialId, tx) =>
  db(tx).passkeyCredential.findUnique({ where: { credentialId } });

const findByIdForUser = (id, userId, tx) =>
  db(tx).passkeyCredential.findFirst({
    where: { id, userId },
    select: { id: true, deviceName: true },
  });

const create = (
  { userId, credentialId, publicKey, counter, transports, deviceName },
  tx,
) =>
  db(tx).passkeyCredential.create({
    data: {
      userId,
      credentialId,
      publicKey,
      counter: BigInt(counter),
      transports,
      deviceName: deviceName || null,
    },
  });

const updateCounter = async (id, currentCounter, counter, now, tx) => {
  const { count } = await db(tx).passkeyCredential.updateMany({
    where: { id, counter: BigInt(currentCounter) },
    data: { counter: BigInt(counter), lastUsedAt: now },
  });
  return count === 1;
};

const deleteForUser = async (id, userId, tx) => {
  const { count } = await db(tx).passkeyCredential.deleteMany({
    where: { id, userId },
  });
  return count === 1;
};

module.exports = {
  listByUser,
  listSummaryByUser,
  findByCredentialId,
  findByIdForUser,
  create,
  updateCounter,
  deleteForUser,
};
