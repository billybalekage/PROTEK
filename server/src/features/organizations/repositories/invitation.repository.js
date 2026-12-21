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

module.exports = { create, findActive, updateStatus };
