"use strict";

jest.mock("../repositories/workspace.repository");
jest.mock("./entitlements.service");

const workspaceRepository = require("../repositories/workspace.repository");
const entitlementsService = require("./entitlements.service");
const service = require("./workspace.service");

test("returns workspace memberships, active workspace, entitlements, and usage", async () => {
  const activeWorkspace = {
    id: "workspace-1",
    name: "Kivu",
    type: "ORGANIZATION",
    status: "ACTIVE",
    role: "OWNER",
    organization: { id: "org-1", name: "Kivu", status: "ACTIVE" },
  };
  workspaceRepository.listActiveMembershipsByUser.mockResolvedValue([
    { role: "OWNER", workspace: activeWorkspace },
  ]);
  entitlementsService.getWorkspaceEntitlements.mockResolvedValue({
    planCode: "TEAM_PRO",
    subscriptionStatus: "TRIAL",
    entitlements: { max_projects: -1, max_members: 10, export_pdf: true },
    usage: {
      projects: { used: 2, limit: -1 },
      members: { used: 1, limit: 1, seatCount: 1 },
      used_projects: 2,
      used_members: 1,
    },
  });

  await expect(
    service.getCurrentContext({
      userId: "user-1",
      activeWorkspace,
    }),
  ).resolves.toEqual({
    workspaces: [{ ...activeWorkspace, role: "OWNER" }],
    activeWorkspace,
    planCode: "TEAM_PRO",
    subscriptionStatus: "TRIAL",
    entitlements: { max_projects: -1, max_members: 10, export_pdf: true },
    usage: {
      projects: { used: 2, limit: -1 },
      members: { used: 1, limit: 1, seatCount: 1 },
      used_projects: 2,
      used_members: 1,
    },
  });
});
