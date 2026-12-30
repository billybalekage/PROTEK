"use strict";

jest.mock("../../../shared/infra/prisma", () => ({ prisma: {} }));

const workspaceRepository = require("./workspace.repository");

test("creates a subscription only from an active plan matching the workspace type", async () => {
  const tx = {
    plan: {
      findUnique: jest.fn().mockResolvedValue({
        id: "plan-free",
        targetType: "PERSONAL",
        isActive: true,
      }),
    },
    workspaceSubscription: {
      create: jest.fn().mockResolvedValue({ id: "subscription-1" }),
    },
  };
  const now = new Date("2026-12-28T12:00:00Z");

  await workspaceRepository.createSubscription(
    {
      workspaceId: "workspace-1",
      planCode: "FREE_PERSONAL",
      expectedWorkspaceType: "PERSONAL",
      status: "ACTIVE",
      seatCount: 1,
      now,
    },
    tx,
  );

  expect(tx.plan.findUnique).toHaveBeenCalledWith({
    where: { code: "FREE_PERSONAL" },
    select: { id: true, targetType: true, isActive: true },
  });
  expect(tx.workspaceSubscription.create).toHaveBeenCalledWith({
    data: {
      workspaceId: "workspace-1",
      planId: "plan-free",
      status: "ACTIVE",
      seatCount: 1,
      createdAt: now,
    },
  });
});

test("rejects a wrong-type plan instead of creating an incomplete subscription", async () => {
  const tx = {
    plan: {
      findUnique: jest.fn().mockResolvedValue({
        id: "plan-team",
        targetType: "ORGANIZATION",
        isActive: true,
      }),
    },
    workspaceSubscription: { create: jest.fn() },
  };

  await expect(
    workspaceRepository.createSubscription(
      {
        workspaceId: "workspace-1",
        planCode: "TEAM_PRO",
        expectedWorkspaceType: "PERSONAL",
        status: "ACTIVE",
      },
      tx,
    ),
  ).rejects.toThrow("Le plan actif TEAM_PRO de type PERSONAL est introuvable.");
  expect(tx.workspaceSubscription.create).not.toHaveBeenCalled();
});

test("counts only unblocked memberships attached to an organization workspace", async () => {
  const tx = {
    workspaceMembership: {
      count: jest.fn().mockResolvedValue(1),
    },
  };

  await workspaceRepository.countActiveOrganizationMembershipsByUser(
    "user-1",
    tx,
  );

  expect(tx.workspaceMembership.count).toHaveBeenCalledWith({
    where: {
      userId: "user-1",
      blockedAt: null,
      workspace: { is: { type: "ORGANIZATION" } },
    },
  });
});

test("loads only an unblocked membership and its workspace context", async () => {
  const tx = {
    workspaceMembership: {
      findFirst: jest.fn().mockResolvedValue(null),
    },
  };

  await workspaceRepository.findActiveMembership(
    "user-1",
    "workspace-1",
    tx,
  );

  expect(tx.workspaceMembership.findFirst).toHaveBeenCalledWith({
    where: {
      userId: "user-1",
      workspaceId: "workspace-1",
      blockedAt: null,
    },
    select: {
      role: true,
      workspace: {
        select: {
          id: true,
          name: true,
          type: true,
          status: true,
          organization: {
            select: { id: true, name: true, status: true },
          },
        },
      },
    },
  });
});

test("fallback queries only active personal memberships", async () => {
  const tx = {
    workspaceMembership: {
      findMany: jest.fn().mockResolvedValue([]),
    },
  };

  await workspaceRepository.findActivePersonalMemberships("user-1", tx);

  expect(tx.workspaceMembership.findMany).toHaveBeenCalledWith({
    where: {
      userId: "user-1",
      blockedAt: null,
      workspace: { is: { type: "PERSONAL" } },
    },
    take: 2,
    orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
    select: {
      role: true,
      workspace: {
        select: {
          id: true,
          name: true,
          type: true,
          status: true,
          organization: {
            select: { id: true, name: true, status: true },
          },
        },
      },
    },
  });
});

test("lists the current user's unblocked workspace memberships", async () => {
  const tx = {
    workspaceMembership: {
      findMany: jest.fn().mockResolvedValue([]),
    },
  };

  await workspaceRepository.listActiveMembershipsByUser("user-1", tx);

  expect(tx.workspaceMembership.findMany).toHaveBeenCalledWith({
    where: { userId: "user-1", blockedAt: null },
    take: 100,
    orderBy: [{ joinedAt: "asc" }, { id: "asc" }],
    select: {
      role: true,
      workspace: {
        select: {
          id: true,
          name: true,
          type: true,
          status: true,
          organization: {
            select: { id: true, name: true, status: true },
          },
        },
      },
    },
  });
});

test("lists active plans and their features for a workspace type", async () => {
  const expected = [{ code: "FREE_PERSONAL" }];
  const tx = {
    plan: { findMany: jest.fn().mockResolvedValue(expected) },
  };

  await expect(
    workspaceRepository.listActivePlans("PERSONAL", tx),
  ).resolves.toBe(expected);
  expect(tx.plan.findMany).toHaveBeenCalledWith({
    where: { targetType: "PERSONAL", isActive: true },
    take: 100,
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      code: true,
      name: true,
      price: true,
      currency: true,
      billingInterval: true,
      features: { select: { key: true, value: true } },
    },
  });
});

test("looks up one active plan by code and workspace type", async () => {
  const tx = {
    plan: { findFirst: jest.fn().mockResolvedValue({ id: "plan-free" }) },
  };

  await workspaceRepository.findActivePlanByCode(
    "FREE_PERSONAL",
    "PERSONAL",
    tx,
  );

  expect(tx.plan.findFirst).toHaveBeenCalledWith({
    where: {
      code: "FREE_PERSONAL",
      targetType: "PERSONAL",
      isActive: true,
    },
    select: { id: true },
  });
});

test("saves the initial plan choice only when no selection has been recorded", async () => {
  const data = {
    planSelectedAt: new Date("2026-12-29T00:00:00Z"),
    requestedPlanCode: "PRO_PERSONAL",
  };
  const tx = {
    workspaceSubscription: { updateMany: jest.fn().mockResolvedValue({ count: 1 }) },
  };

  await workspaceRepository.saveInitialPlanSelection(
    "workspace-1",
    data,
    tx,
  );

  expect(tx.workspaceSubscription.updateMany).toHaveBeenCalledWith({
    where: { workspaceId: "workspace-1", planSelectedAt: null },
    data,
  });
});
