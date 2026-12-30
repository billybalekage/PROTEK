"use strict";

jest.mock("../../../shared/infra/prisma", () => ({ prisma: {} }));

const organizationRepository = require("./organization.repository");

test("purges expired organizations with one filtered deleteMany", async () => {
  const tx = {
    organization: {
      findMany: jest.fn(),
      deleteMany: jest.fn().mockResolvedValue({ count: 2 }),
    },
  };
  const now = new Date("2026-12-29T00:00:00Z");

  await expect(organizationRepository.purgeExpired(now, tx)).resolves.toBe(2);

  expect(tx.organization.deleteMany).toHaveBeenCalledWith({
    where: {
      status: "DELETION_PENDING",
      deletionScheduledAt: { lte: now },
    },
  });
  expect(tx.organization.findMany).not.toHaveBeenCalled();
});

test("selects only billing fields and caps unpaid invoices", async () => {
  const tx = {
    organization: { findUnique: jest.fn().mockResolvedValue(null) },
  };

  await organizationRepository.getBillingStatus("org-1", tx);

  expect(tx.organization.findUnique).toHaveBeenCalledWith({
    where: { id: "org-1" },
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
});
