"use strict";

const crypto = require("crypto");
const request = require("supertest");
process.env.STRIPE_WEBHOOK_SECRET = "whsec_application_route_test_secret";

jest.mock("../features/auth/providers/tokenBlacklist", () => ({
  isRevoked: jest.fn().mockResolvedValue(false),
}));
jest.mock("../features/auth/repositories/session.repository", () => ({
  findActiveById: jest.fn().mockResolvedValue({
    id: "session-1",
    userId: "user-1",
    user: { status: "ACTIVE" },
  }),
}));
jest.mock("../features/billing/services/stripeWebhook.service", () => ({
  processStripeEvent: jest.fn(),
}));
jest.mock("../features/workspaces/repositories/workspace.repository", () => ({
  ...jest.requireActual("../features/workspaces/repositories/workspace.repository"),
  findActivePersonalMemberships: jest.fn(),
}));
jest.mock("../features/organizations/repositories/project.repository", () => ({
  ...jest.requireActual("../features/organizations/repositories/project.repository"),
  listByWorkspace: jest.fn(),
}));

const app = require("../app/app");
const tokenBlacklist = require("../features/auth/providers/tokenBlacklist");
const sessionRepo = require("../features/auth/repositories/session.repository");
const workspaceRepository = require("../features/workspaces/repositories/workspace.repository");
const projectRepository = require("../features/organizations/repositories/project.repository");
const stripeWebhookService = require("../features/billing/services/stripeWebhook.service");
const { signAccessToken } = require("../features/auth/providers/jwt.provider");

const signStripePayload = (payload) => {
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = crypto
    .createHmac("sha256", process.env.STRIPE_WEBHOOK_SECRET)
    .update(`${timestamp}.${payload}`)
    .digest("hex");
  return `t=${timestamp},v1=${signature}`;
};

describe("API application", () => {
  beforeEach(() => {
    tokenBlacklist.isRevoked.mockResolvedValue(false);
    sessionRepo.findActiveById.mockResolvedValue({
      id: "session-1",
      userId: "user-1",
      user: { status: "ACTIVE" },
    });
    stripeWebhookService.processStripeEvent.mockResolvedValue({
      duplicate: false,
      handled: true,
    });
    workspaceRepository.findActivePersonalMemberships.mockResolvedValue([
      {
        role: "OWNER",
        workspace: {
          id: "workspace-personal",
          name: "Personnel",
          type: "PERSONAL",
          status: "ACTIVE",
          organization: null,
        },
      },
    ]);
    projectRepository.listByWorkspace.mockResolvedValue([]);
  });

  test("GET /health returns the service status and request ID", async () => {
    const response = await request(app).get("/health").expect(200);

    expect(response.body.status).toBe("ok");
    expect(response.body.timestamp).toBeDefined();
    expect(response.headers["x-request-id"]).toBeDefined();
  });

  test("unknown routes return the standard 404 response", async () => {
    const response = await request(app).get("/does-not-exist").expect(404);

    expect(response.body).toMatchObject({
      success: false,
      error: {
        code: "ROUTE_NOT_FOUND",
        requestId: response.headers["x-request-id"],
      },
    });
  });

  test("async route errors reach the error handler without exposing a stack", async () => {
    const response = await request(app).get("/_debug/async-error").expect(500);

    expect(response.body).toMatchObject({
      success: false,
      error: {
        code: "INTERNAL_ERROR",
        message: "Erreur interne du serveur.",
      },
    });
    expect(response.body.error.stack).toBeUndefined();
  });

  test("versioned API rejects requests without a verified bearer token", async () => {
    const response = await request(app)
      .get("/api/v1/projects")
      .set("X-Tenant-Id", "spoofed-tenant")
      .expect(401);

    expect(response.body.error.code).toBe("TOKEN_INVALID");
  });

  test("versioned API lists personal projects without an organization", async () => {
    const { token } = signAccessToken({
      userId: "user-1",
      email: "user@example.com",
      sessionId: "session-1",
    });

    const response = await request(app)
      .get("/api/v1/projects")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.data).toEqual([]);
    expect(projectRepository.listByWorkspace).toHaveBeenCalledWith(
      "workspace-personal",
      { limit: 20, cursor: undefined },
    );
  });

  test("versioned API rejects revoked access tokens", async () => {
    tokenBlacklist.isRevoked.mockResolvedValue(true);
    const { token } = signAccessToken({
      userId: "user-1",
      email: "user@example.com",
      sessionId: "session-1",
    });

    const response = await request(app)
      .get("/api/v1/projects")
      .set("Authorization", `Bearer ${token}`)
      .expect(401);

    expect(response.body.error.code).toBe("TOKEN_INVALID");
  });

  test("versioned API rejects tokens for inactive sessions", async () => {
    sessionRepo.findActiveById.mockResolvedValue(null);
    const { token } = signAccessToken({
      userId: "user-1",
      email: "user@example.com",
      sessionId: "session-1",
    });

    const response = await request(app)
      .get("/api/v1/projects")
      .set("Authorization", `Bearer ${token}`)
      .expect(401);

    expect(response.body.error.code).toBe("TOKEN_INVALID");
  });

  test("mounted Stripe webhook verifies the raw body before processing", async () => {
    const payload = JSON.stringify({
      id: "evt_app_route",
      type: "customer.subscription.updated",
      data: { object: { id: "sub_1" } },
    });

    await request(app)
      .post("/api/v1/billing/webhooks/stripe")
      .set("Content-Type", "application/json")
      .set("stripe-signature", signStripePayload(payload))
      .send(payload)
      .expect(200);

    expect(stripeWebhookService.processStripeEvent).toHaveBeenCalledWith(
      JSON.parse(payload),
    );
  });
});
