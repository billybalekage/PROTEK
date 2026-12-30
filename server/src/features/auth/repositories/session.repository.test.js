"use strict";

jest.mock("../../../shared/infra/prisma", () => ({ prisma: {} }));

const sessionRepository = require("./session.repository");

test("lists a bounded, active-session page scoped to its user", async () => {
  const tx = {
    session: {
      findFirst: jest.fn().mockResolvedValue({
        id: "7b879e13-3421-4f2f-94d6-99957acdba75",
      }),
      findMany: jest.fn().mockResolvedValue([]),
    },
  };
  const cursor = "7b879e13-3421-4f2f-94d6-99957acdba75";

  await sessionRepository.listActiveByUser(
    "user-1",
    { limit: 20, cursor },
    tx,
  );

  expect(tx.session.findFirst).toHaveBeenCalledWith({
    where: { id: cursor, userId: "user-1", revokedAt: null },
    select: { id: true },
  });
  expect(tx.session.findMany).toHaveBeenCalledWith(
    expect.objectContaining({
      where: { userId: "user-1", revokedAt: null },
      cursor: { id: cursor },
      skip: 1,
      take: 21,
      orderBy: [{ lastActivityAt: "desc" }, { id: "desc" }],
    }),
  );
});
