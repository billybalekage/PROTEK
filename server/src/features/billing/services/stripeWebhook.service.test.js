"use strict";

jest.mock("../../../shared/infra/prisma", () => ({
  prisma: {
    $transaction: jest.fn(),
    billingWebhookEvent: { findUnique: jest.fn() },
  },
}));

const { prisma } = require("../../../shared/infra/prisma");
const { processStripeEvent } = require("./stripeWebhook.service");

const createTransaction = () => ({
  billingWebhookEvent: {
    findUnique: jest.fn().mockResolvedValue(null),
    create: jest.fn().mockResolvedValue({ id: "event-row-1" }),
    update: jest.fn().mockResolvedValue({}),
  },
  workspaceSubscription: {
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn().mockResolvedValue({}),
    create: jest.fn().mockResolvedValue({}),
  },
  workspace: {
    findUnique: jest.fn(),
  },
  plan: {
    findFirst: jest.fn(),
    findUnique: jest.fn(),
  },
  project: {
    delete: jest.fn(),
    deleteMany: jest.fn(),
  },
});

const updatedSubscriptionEvent = (overrides = {}) => ({
  id: "evt_subscription_update",
  type: "customer.subscription.updated",
  data: {
    object: {
      id: "sub_1",
      customer: "cus_1",
      status: "active",
      metadata: { workspaceId: "workspace-1" },
      current_period_start: 1_800_000_000,
      current_period_end: 1_802_592_000,
      items: {
        data: [{ price: { id: "price_team" }, quantity: 4 }],
      },
      ...overrides,
    },
  },
});

describe("Stripe webhook subscription synchronization", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test("updates the workspace plan, status, seats and billing period transactionally", async () => {
    const tx = createTransaction();
    tx.workspaceSubscription.findFirst.mockResolvedValue({
      workspaceId: "workspace-1",
    });
    tx.workspaceSubscription.findUnique.mockResolvedValue({
      workspaceId: "workspace-1",
      paymentProvider: "stripe",
      externalSubscriptionId: "sub_1",
      status: "ACTIVE",
    });
    tx.workspace.findUnique.mockResolvedValue({
      id: "workspace-1",
      type: "ORGANIZATION",
    });
    tx.plan.findFirst.mockResolvedValue({
      id: "plan-team",
      paymentProvider: "stripe",
      targetType: "ORGANIZATION",
    });
    prisma.$transaction.mockImplementation((callback) => callback(tx));

    const result = await processStripeEvent(updatedSubscriptionEvent());

    expect(result).toMatchObject({ duplicate: false, handled: true });
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(tx.workspaceSubscription.update).toHaveBeenCalledWith({
      where: { workspaceId: "workspace-1" },
      data: expect.objectContaining({
        planId: "plan-team",
        status: "ACTIVE",
        seatCount: 4,
        paymentProvider: "stripe",
        externalCustomerId: "cus_1",
        externalSubscriptionId: "sub_1",
        currentPeriodStart: new Date(1_800_000_000 * 1000),
        currentPeriodEnd: new Date(1_802_592_000 * 1000),
      }),
    });
    expect(tx.billingWebhookEvent.update).toHaveBeenCalledWith({
      where: { id: "event-row-1" },
      data: { status: "PROCESSED", processedAt: expect.any(Date) },
    });
  });

  test("creates a workspace subscription from a verified provider subscription event", async () => {
    const tx = createTransaction();
    tx.workspaceSubscription.findFirst.mockResolvedValue(null);
    tx.workspaceSubscription.findUnique.mockResolvedValue(null);
    tx.workspace.findUnique.mockResolvedValue({
      id: "workspace-1",
      type: "ORGANIZATION",
    });
    tx.plan.findFirst.mockResolvedValue({
      id: "plan-team",
      paymentProvider: "stripe",
      targetType: "ORGANIZATION",
    });
    prisma.$transaction.mockImplementation((callback) => callback(tx));

    await processStripeEvent(
      updatedSubscriptionEvent({ status: "trialing" }),
    );

    expect(tx.workspaceSubscription.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        workspaceId: "workspace-1",
        planId: "plan-team",
        status: "TRIAL",
        seatCount: 4,
        paymentProvider: "stripe",
        externalSubscriptionId: "sub_1",
      }),
    });
  });

  test("acknowledges a previously processed event without repeating the update", async () => {
    const tx = createTransaction();
    tx.billingWebhookEvent.findUnique.mockResolvedValue({
      status: "PROCESSED",
      processedAt: new Date(),
    });
    prisma.$transaction.mockImplementation((callback) => callback(tx));

    const result = await processStripeEvent(updatedSubscriptionEvent());

    expect(result).toEqual({ duplicate: true, handled: false });
    expect(tx.workspaceSubscription.update).not.toHaveBeenCalled();
    expect(tx.billingWebhookEvent.create).not.toHaveBeenCalled();
  });

  test.each([
    ["invoice.payment_failed", { subscription: "sub_1" }, "PAST_DUE"],
    ["customer.subscription.deleted", { id: "sub_1" }, "CANCELLED"],
  ])("%s changes status without deleting projects", async (type, object, status) => {
    const tx = createTransaction();
    tx.workspaceSubscription.findFirst.mockResolvedValue({
      workspaceId: "workspace-1",
    });
    tx.workspaceSubscription.findUnique.mockResolvedValue({
      externalSubscriptionId: "sub_1",
    });
    prisma.$transaction.mockImplementation((callback) => callback(tx));

    await processStripeEvent({
      id: `evt_${type}`,
      type,
      data: { object },
    });

    expect(tx.workspaceSubscription.update).toHaveBeenCalledWith({
      where: { workspaceId: "workspace-1" },
      data: { status },
    });
    expect(tx.project.delete).not.toHaveBeenCalled();
    expect(tx.project.deleteMany).not.toHaveBeenCalled();
  });
});
