"use strict";

jest.mock("../../../shared/infra/prisma", () => ({ prisma: {} }));

const membershipRepository = require("./membership.repository");

test("lists members within one organization with a stable hard limit", async () => {
  const tx = {
    userOrganization: { findMany: jest.fn().mockResolvedValue([]) },
  };

  await membershipRepository.listByOrganization("org-1", tx);

  expect(tx.userOrganization.findMany).toHaveBeenCalledWith(
    expect.objectContaining({
      where: { organizationId: "org-1" },
      take: 100,
      orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
    }),
  );
});

test("looks up the owner using an organization-scoped SQL filter", async () => {
  const tx = {
    userOrganization: { findFirst: jest.fn().mockResolvedValue(null) },
  };

  await membershipRepository.findOwnerByOrganization("org-1", tx);

  expect(tx.userOrganization.findFirst).toHaveBeenCalledWith({
    where: { organizationId: "org-1", role: "OWNER" },
    select: { userId: true },
  });
});
