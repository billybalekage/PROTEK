"use strict";

jest.mock("../../../shared/infra/prisma", () => ({ prisma: {} }));

const passkeyRepository = require("./passkey.repository");

test("loads bounded registration credentials with only WebAuthn fields", async () => {
  const tx = {
    passkeyCredential: { findMany: jest.fn().mockResolvedValue([]) },
  };

  await passkeyRepository.listByUser("user-1", tx);

  expect(tx.passkeyCredential.findMany).toHaveBeenCalledWith({
    where: { userId: "user-1" },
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
});

test("loads only public passkey fields for the account list", async () => {
  const tx = {
    passkeyCredential: { findMany: jest.fn().mockResolvedValue([]) },
  };

  await passkeyRepository.listSummaryByUser("user-1", tx);

  expect(tx.passkeyCredential.findMany).toHaveBeenCalledWith({
    where: { userId: "user-1" },
    take: 100,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: { id: true, deviceName: true, createdAt: true, lastUsedAt: true },
  });
});
