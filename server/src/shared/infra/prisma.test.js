"use strict";

const mockTransaction = jest.fn();
jest.mock("../../config/db", () => ({
  prisma: { $transaction: (...args) => mockTransaction(...args) },
}));

const { runInSerializableTransaction } = require("./prisma");

beforeEach(() => {
  mockTransaction.mockReset();
});

test("uses serializable isolation and retries a transaction conflict", async () => {
  const callback = jest.fn().mockResolvedValue("committed");
  mockTransaction
    .mockRejectedValueOnce({ code: "P2034" })
    .mockImplementation((fn) => fn({}));

  await expect(runInSerializableTransaction(callback)).resolves.toBe(
    "committed",
  );

  expect(mockTransaction).toHaveBeenCalledTimes(2);
  expect(mockTransaction).toHaveBeenNthCalledWith(
    1,
    callback,
    expect.objectContaining({ isolationLevel: "Serializable" }),
  );
});
