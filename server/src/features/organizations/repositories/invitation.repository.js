"use strict";

const { prisma } = require("../../../shared/infra/prisma");

const db = (tx) => tx || prisma;

async function create(data, tx) {
  return db(tx).invitation.create({
    data,
    select: {
      id: true,
      organizationId: true,
      email: true,
      role: true,
      expiresAt: true,
      status: true,
      createdAt: true,
    },
  });
}

async function findActive(id, organizationId, now, tx) {
  return  db(tx).invitation.findFirst({
    where: {
      id,
      organizationId,
      status: "PENDING",
      expiresAt: { gt: now },
    },
  });
}

async function updateStatus(id, status, tx) {
  return db(tx).invitation.update({
    where: { id },
    data: { status },
  });
}

async function updateStatusIfPending(id, organizationId, now, tx) {
  const { count } = await db(tx).invitation.updateMany({
    where: {
      id,
      organizationId,
      status: "PENDING",
      expiresAt: { gt: now },
    },
    data: { status: "ACCEPTED" },
  });
  return count === 1;
}

module.exports = {
  create,
  findActive,
  updateStatus,
  updateStatusIfPending,
};
