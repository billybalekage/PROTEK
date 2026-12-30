"use strict";

const { prisma } = require("../../../shared/infra/prisma");

const db = (tx) => tx || prisma;

const findByUserAndOrg = (userId, organizationId, tx) =>
  db(tx).userOrganization.findUnique({
    where: { userId_organizationId: { userId, organizationId } },
    select: { organizationId: true, role: true, blockedAt: true },
  }).then((membership) => (membership?.blockedAt ? null : membership));

const findAnyByUserAndOrg = (userId, organizationId, tx) =>
  db(tx).userOrganization.findUnique({
    where: { userId_organizationId: { userId, organizationId } },
    select: { organizationId: true, role: true, blockedAt: true },
  });

const createOwner = (userId, organizationId, tx) =>
  db(tx).userOrganization.create({
    data: {
      userId,
      organizationId,
      role: "OWNER",
    },
    select: {
      organizationId: true,
      role: true,
    },
  });

const create = (userId, organizationId, role, tx) =>
  db(tx).userOrganization.create({
    data: { userId, organizationId, role },
  });

const listByOrganization = (organizationId, tx) =>
  db(tx).userOrganization.findMany({
    where: { organizationId },
    take: 100,
    orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      userId: true,
      role: true,
      blockedAt: true,
      blockedReason: true,
      joinedAt: true,
    },
  });

const findOwnerByOrganization = (organizationId, tx) =>
  db(tx).userOrganization.findFirst({
    where: { organizationId, role: "OWNER" },
    select: { userId: true },
  });

const updateRole = (organizationId, userId, role, tx) =>
  db(tx).userOrganization.update({
    where: { userId_organizationId: { userId, organizationId } },
    data: { role },
  });

const block = (organizationId, userId, data, tx) =>
  db(tx).userOrganization.update({
    where: { userId_organizationId: { userId, organizationId } },
    data,
  });

const remove = (organizationId, userId, tx) =>
  db(tx).userOrganization.delete({
    where: { userId_organizationId: { userId, organizationId } },
  });

const transferOwner = async (organizationId, currentOwnerId, nextOwnerId, tx) => {
  await db(tx).userOrganization.update({
    where: {
      userId_organizationId: {
        userId: currentOwnerId,
        organizationId,
      },
    },
    data: { role: "ORG_ADMIN" },
  });
  return db(tx).userOrganization.update({
    where: {
      userId_organizationId: {
        userId: nextOwnerId,
        organizationId,
      },
    },
    data: { role: "OWNER" },
  });
};

module.exports = {
  findByUserAndOrg,
  findAnyByUserAndOrg,
  createOwner,
  create,
  listByOrganization,
  findOwnerByOrganization,
  updateRole,
  block,
  remove,
  transferOwner,
};
