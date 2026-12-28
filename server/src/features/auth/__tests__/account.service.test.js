"use strict";

jest.mock("../../../shared/infra/prisma", () => ({
  prisma: {},
  runInTransaction: jest.fn((callback) => callback({})),
}));
jest.mock("../../../shared/audit/audit.service");
jest.mock("../repositories/user.repository");
jest.mock("../../workspaces/repositories/workspace.repository");

const userRepository = require("../repositories/user.repository");
const workspaceRepository = require("../../workspaces/repositories/workspace.repository");
const service = require("../services/account.service");

beforeEach(() => {
  jest.resetAllMocks();
  userRepository.findById.mockResolvedValue({ id: "user-1" });
});

test.each([
  [0, false],
  [1, true],
])("reports active organization membership count %i", async (count, hasOrganization) => {
  workspaceRepository.countActiveOrganizationMembershipsByUser.mockResolvedValue(
    count,
  );

  await expect(service.getMe("user-1")).resolves.toEqual({
    id: "user-1",
    hasOrganization,
  });
  expect(
    workspaceRepository.countActiveOrganizationMembershipsByUser,
  ).toHaveBeenCalledWith("user-1");
});
