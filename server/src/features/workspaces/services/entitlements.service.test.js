"use strict";

jest.mock("../repositories/entitlements.repository");

const repository = require("../repositories/entitlements.repository");
const service = require("./entitlements.service");
const { ForbiddenError } = require("../../../shared/errors/auth.error");

const subscription = ({
  code = "FREE_PERSONAL",
  type = "PERSONAL",
  status = "ACTIVE",
  seatCount = 1,
  features = [
    { key: "max_projects", value: 3 },
    { key: "max_members", value: 1 },
    { key: "export_pdf", value: false },
  ],
} = {}) => ({
  status,
  seatCount,
  currentPeriodEnd: null,
  planSelectedAt: null,
  requestedPlanCode: null,
  workspace: { type, organization: null },
  plan: {
    code,
    targetType: type,
    features,
  },
});

beforeEach(() => {
  jest.clearAllMocks();
  repository.findWorkspaceSubscription.mockResolvedValue(subscription());
  repository.countProjects.mockResolvedValue(0);
  repository.countActiveMembers.mockResolvedValue(1);
  repository.countPendingInvitations.mockResolvedValue(0);
});

test("blocks the fourth project on FREE_PERSONAL", async () => {
  await expect(
    service.assertWithinLimit("workspace-1", "max_projects", 3),
  ).rejects.toMatchObject({ statusCode: 403 });
});

test("continues blocking creations when usage exceeds a downgraded plan limit", async () => {
  await expect(
    service.assertWithinLimit("workspace-1", "max_projects", 10),
  ).rejects.toMatchObject({ statusCode: 403 });
});

test("denies export_pdf when the plan feature is false", async () => {
  await expect(
    service.assertCanUseFeature("workspace-1", "export_pdf"),
  ).rejects.toBeInstanceOf(ForbiddenError);
});

test("resolves absent feature and quota keys to unavailable values", async () => {
  repository.findWorkspaceSubscription.mockResolvedValue(
    subscription({ features: [] }),
  );

  await expect(
    service.getWorkspaceEntitlements("workspace-1"),
  ).resolves.toMatchObject({
    entitlements: {
      max_projects: 0,
      max_members: 0,
      export_pdf: false,
    },
  });
  await expect(
    service.assertCanUseFeature("workspace-1", "export_pdf"),
  ).rejects.toBeInstanceOf(ForbiddenError);
});

test("allows TEAM_PRO premium features and unlimited projects", async () => {
  repository.findWorkspaceSubscription.mockResolvedValue(
    subscription({
      code: "TEAM_PRO",
      type: "ORGANIZATION",
      seatCount: 10,
      features: [
        { key: "max_projects", value: -1 },
        { key: "max_members", value: 10 },
        { key: "export_pdf", value: true },
      ],
    }),
  );

  await expect(
    service.assertCanUseFeature("workspace-1", "export_pdf"),
  ).resolves.toBeUndefined();
  await expect(
    service.assertWithinLimit("workspace-1", "max_projects", 10000),
  ).resolves.toBeUndefined();
});

test("uses the lower of the plan member limit and purchased seats", async () => {
  repository.findWorkspaceSubscription.mockResolvedValue(
    subscription({
      code: "TEAM_PRO",
      type: "ORGANIZATION",
      seatCount: 2,
      features: [
        { key: "max_projects", value: -1 },
        { key: "max_members", value: 10 },
      ],
    }),
  );

  await expect(
    service.assertWithinLimit("workspace-1", "max_members", 2),
  ).rejects.toBeInstanceOf(ForbiddenError);
});

test("denies new quota-consuming actions when subscription is past due", async () => {
  repository.findWorkspaceSubscription.mockResolvedValue(
    subscription({ status: "PAST_DUE" }),
  );

  await expect(
    service.assertWithinLimit("workspace-1", "max_projects", 0),
  ).rejects.toBeInstanceOf(ForbiddenError);
});

test("returns plan limits and current project and reserved-member usage", async () => {
  repository.countProjects.mockResolvedValue(2);
  repository.countActiveMembers.mockResolvedValue(1);
  repository.countPendingInvitations.mockResolvedValue(2);

  await expect(
    service.getWorkspaceEntitlements("workspace-1"),
  ).resolves.toMatchObject({
    planSelected: false,
    requestedPlanCode: null,
    planCode: "FREE_PERSONAL",
    subscriptionStatus: "ACTIVE",
    entitlements: {
      max_projects: 3,
      max_members: 1,
      export_pdf: false,
    },
    usage: {
      projects: { used: 2, limit: 3 },
      members: {
        used: 3,
        limit: 1,
        seatCount: 1,
        active: 1,
        pendingInvitations: 2,
      },
      used_projects: 2,
      used_members: 3,
    },
  });
});
