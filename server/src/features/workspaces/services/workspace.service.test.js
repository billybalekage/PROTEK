"use strict";

jest.mock("../../../shared/infra/prisma", () => ({
  runInTransaction: jest.fn((callback) => callback({})),
}));
jest.mock("../../../shared/audit/audit.service");
jest.mock("../repositories/workspace.repository");
jest.mock("./entitlements.service");

const { runInTransaction } = require("../../../shared/infra/prisma");
const audit = require("../../../shared/audit/audit.service");
const workspaceRepository = require("../repositories/workspace.repository");
const entitlementsService = require("./entitlements.service");
const service = require("./workspace.service");

beforeEach(() => {
  jest.clearAllMocks();
  runInTransaction.mockImplementation((callback) => callback({}));
});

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
    requestedPlanCode: null,
    planSelected: true,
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
    requestedPlanCode: null,
    subscriptionStatus: "TRIAL",
    entitlements: { max_projects: -1, max_members: 10, export_pdf: true },
    usage: {
      projects: { used: 2, limit: -1 },
      members: { used: 1, limit: 1, seatCount: 1 },
      used_projects: 2,
      used_members: 1,
    },
    needsPlanSelection: false,
  });
});

test("requires an owner to select a plan when the subscription has no selection", async () => {
  const activeWorkspace = { id: "workspace-1", type: "PERSONAL", role: "OWNER" };
  workspaceRepository.listActiveMembershipsByUser.mockResolvedValue([]);
  entitlementsService.getWorkspaceEntitlements.mockResolvedValue({
    planCode: "FREE_PERSONAL",
    requestedPlanCode: null,
    planSelected: false,
    subscriptionStatus: "ACTIVE",
    entitlements: {},
    usage: {},
  });

  await expect(
    service.getCurrentContext({ userId: "user-1", activeWorkspace }),
  ).resolves.toMatchObject({ needsPlanSelection: true });
});

test("returns only active plans for the active workspace type", async () => {
  workspaceRepository.listActivePlans.mockResolvedValue([
    {
      id: "plan-free",
      code: "FREE_PERSONAL",
      name: "Basic",
      price: { toString: () => "0" },
      currency: "USD",
      billingInterval: "MONTHLY",
      features: [{ key: "max_projects", value: 3 }],
    },
  ]);

  await expect(
    service.listPlans({ activeWorkspace: { type: "PERSONAL" } }),
  ).resolves.toEqual([
    {
      id: "plan-free",
      code: "FREE_PERSONAL",
      name: "Basic",
      price: 0,
      currency: "USD",
      billingInterval: "MONTHLY",
      features: { max_projects: 3 },
    },
  ]);
  expect(workspaceRepository.listActivePlans).toHaveBeenCalledWith("PERSONAL");
});

test("selects the free plan and records the choice atomically for the owner", async () => {
  const tx = { transaction: true };
  runInTransaction.mockImplementation((callback) => callback(tx));
  workspaceRepository.findActivePlanByCode.mockResolvedValue({
    id: "plan-free",
  });
  workspaceRepository.saveInitialPlanSelection.mockResolvedValue({ count: 1 });
  const now = new Date("2026-12-29T00:00:00Z");

  await expect(
    service.selectPlan(
      {
        userId: "user-1",
        activeWorkspace: {
          id: "workspace-1",
          type: "PERSONAL",
          role: "OWNER",
        },
        planCode: "FREE_PERSONAL",
      },
      { ipAddress: "127.0.0.1", now },
    ),
  ).resolves.toEqual({
    planCode: "FREE_PERSONAL",
    paymentRequired: false,
  });

  expect(workspaceRepository.saveInitialPlanSelection).toHaveBeenCalledWith(
    "workspace-1",
    {
      planSelectedAt: now,
      requestedPlanCode: null,
      planId: "plan-free",
    },
    tx,
  );
  expect(workspaceRepository.findActivePlanByCode).toHaveBeenCalledWith(
    "FREE_PERSONAL",
    "PERSONAL",
    tx,
  );
  expect(audit.record).toHaveBeenCalledWith(
    expect.objectContaining({
      action: "PLAN_SELECTED",
      userId: "user-1",
      details: { workspaceId: "workspace-1", planCode: "FREE_PERSONAL" },
    }),
    tx,
  );
});

test("stores paid plan requests without activating them", async () => {
  workspaceRepository.findActivePlanByCode.mockResolvedValue({
    id: "plan-pro",
  });
  workspaceRepository.saveInitialPlanSelection.mockResolvedValue({ count: 1 });

  await expect(
    service.selectPlan({
      userId: "user-1",
      activeWorkspace: {
        id: "workspace-1",
        type: "PERSONAL",
        role: "OWNER",
      },
      planCode: "PRO_PERSONAL",
    }),
  ).resolves.toEqual({
    planCode: "PRO_PERSONAL",
    paymentRequired: true,
  });

  expect(workspaceRepository.saveInitialPlanSelection).toHaveBeenCalledWith(
    "workspace-1",
    expect.objectContaining({
      requestedPlanCode: "PRO_PERSONAL",
      planSelectedAt: expect.any(Date),
    }),
    {},
  );
  expect(workspaceRepository.saveInitialPlanSelection.mock.calls[0][1]).not
    .toHaveProperty("planId");
});

test("rejects non-owners, unavailable plans, and repeated initial selections", async () => {
  await expect(
    service.selectPlan({
      userId: "user-1",
      activeWorkspace: {
        id: "workspace-1",
        type: "PERSONAL",
        role: "MEMBER",
      },
      planCode: "FREE_PERSONAL",
    }),
  ).rejects.toMatchObject({ statusCode: 403 });

  workspaceRepository.findActivePlanByCode.mockResolvedValue(null);
  await expect(
    service.selectPlan({
      userId: "user-1",
      activeWorkspace: {
        id: "workspace-1",
        type: "PERSONAL",
        role: "OWNER",
      },
      planCode: "MISSING",
    }),
  ).rejects.toMatchObject({ code: "VALIDATION_ERROR" });

  workspaceRepository.findActivePlanByCode.mockResolvedValue({
    id: "plan-free",
  });
  workspaceRepository.saveInitialPlanSelection.mockResolvedValue({ count: 0 });
  await expect(
    service.selectPlan({
      userId: "user-1",
      activeWorkspace: {
        id: "workspace-1",
        type: "PERSONAL",
        role: "OWNER",
      },
      planCode: "FREE_PERSONAL",
    }),
  ).rejects.toMatchObject({ statusCode: 403 });
});
