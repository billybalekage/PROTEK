"use strict";

const { prisma } = require("../../../shared/infra/prisma");

const db = (tx) => tx || prisma;

const listByUser = (userId, tx) =>
  db(tx).passkeyCredential.findMany({
    where: { userId },
    orderBy: { createdAt: "asc" },
  });

const findByCredentialId = (credentialId, tx) =>
  db(tx).passkeyCredential.findUnique({ where: { credentialId } });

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

module.exports = { listByUser, findByCredentialId, create, updateCounter };
