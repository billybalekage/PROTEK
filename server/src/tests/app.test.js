"use strict";

const request = require("supertest");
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

const app = require("../app/app");
const tokenBlacklist = require("../features/auth/providers/tokenBlacklist");
const sessionRepo = require("../features/auth/repositories/session.repository");
const { signAccessToken } = require("../features/auth/providers/jwt.provider");

describe("API application", () => {
  beforeEach(() => {
    tokenBlacklist.isRevoked.mockResolvedValue(false);
    sessionRepo.findActiveById.mockResolvedValue({
      id: "session-1",
      userId: "user-1",
      user: { status: "ACTIVE" },
    });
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

  test("versioned API accepts personal accounts without an organization", async () => {
    const { token } = signAccessToken({
      userId: "user-1",
      email: "user@example.com",
      sessionId: "session-1",
    });

    const response = await request(app)
      .get("/api/v1/projects")
      .set("Authorization", `Bearer ${token}`)
      .expect(404);

    expect(response.body.error.code).toBe("ROUTE_NOT_FOUND");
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
});
