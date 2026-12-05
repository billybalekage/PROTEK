"use strict";

const { prisma } = require("../../../shared/infra/prisma");
const { sha256 } = require("../providers/hash.provider");

const db = (tx) => tx || prisma;

const create = ({ token, purpose, userId, sessionId, challenge, expiresAt }, tx) =>
  db(tx).authChallenge.create({
    data: {
      id: sha256(token),
      purpose,
      userId: userId || null,
      sessionId: sessionId || null,
      challenge: challenge || null,
      expiresAt,
    },
  });

const findActive = (token, purpose, now = new Date(), tx) =>
  db(tx).authChallenge.findFirst({
    where: {
      id: sha256(token),
      purpose,
      consumedAt: null,
      expiresAt: { gt: now },
    },
  });

const consume = async (id, purpose, now, tx) => {
  const { count } = await db(tx).authChallenge.updateMany({
    where: { id, purpose, consumedAt: null, expiresAt: { gt: now } },
    data: { consumedAt: now },
  });
  return count === 1;
};

const consumeForUser = (userId, purpose, now, tx) =>
  db(tx).authChallenge.updateMany({
    where: { userId, purpose, consumedAt: null },
    data: { consumedAt: now },
  });

const deleteExpired = (before, tx) =>
  db(tx).authChallenge.deleteMany({ where: { expiresAt: { lt: before } } });

module.exports = { create, findActive, consume, consumeForUser, deleteExpired };
