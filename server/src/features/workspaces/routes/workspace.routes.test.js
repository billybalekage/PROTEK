"use strict";

const express = require("express");
const request = require("supertest");

jest.mock("../services/workspace.service");

const workspaceService = require("../services/workspace.service");
const router = require("./workspace.routes");

beforeEach(() => {
  jest.clearAllMocks();
});

test("exposes the authenticated workspace context, entitlements, and usage", async () => {
  const activeWorkspace = {
    id: "workspace-1",
    name: "Kivu",
    type: "ORGANIZATION",
    status: "ACTIVE",
    role: "OWNER",
    organization: { id: "org-1", name: "Kivu", status: "ACTIVE" },
  };
  const data = {
    workspaces: [activeWorkspace],
    activeWorkspace,
    planCode: "TEAM_PRO",
    subscriptionStatus: "TRIAL",
    entitlements: { max_projects: -1, max_members: 10, export_pdf: true },
    usage: {
      projects: { used: 0, limit: -1 },
      members: { used: 1, limit: 1, seatCount: 1 },
    },
  };
  workspaceService.getCurrentContext.mockResolvedValue(data);
  const app = express();
  app.use((req, _res, next) => {
    req.auth = { userId: "user-1" };
    req.workspace = activeWorkspace;
    next();
  });
  app.use(router);

  const response = await request(app)
    .get("/current/entitlements")
    .expect(200, { data });

  expect(response.headers["cache-control"]).toBe("no-store");
  expect(workspaceService.getCurrentContext).toHaveBeenCalledWith({
    userId: "user-1",
    activeWorkspace,
  });
});

test("lists plans and accepts a validated initial plan selection", async () => {
  const activeWorkspace = {
    id: "workspace-1",
    type: "PERSONAL",
    role: "OWNER",
  };
  workspaceService.listPlans.mockResolvedValue([
    { code: "FREE_PERSONAL", price: 0 },
  ]);
  workspaceService.selectPlan.mockResolvedValue({
    planCode: "FREE_PERSONAL",
    paymentRequired: false,
  });
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.auth = { userId: "user-1" };
    req.workspace = activeWorkspace;
    next();
  });
  app.use(router);
  app.use((error, _req, res, _next) =>
    res.status(error.statusCode || 500).json({ error: error.code }),
  );

  await request(app)
    .get("/current/plans")
    .expect(200, { data: [{ code: "FREE_PERSONAL", price: 0 }] });
  await request(app)
    .put("/current/plan")
    .send({ planCode: "FREE_PERSONAL" })
    .expect(200, {
      data: { planCode: "FREE_PERSONAL", paymentRequired: false },
    });

  expect(workspaceService.listPlans).toHaveBeenCalledWith({
    activeWorkspace: activeWorkspace,
  });
  expect(workspaceService.selectPlan).toHaveBeenCalledWith(
    {
      userId: "user-1",
      activeWorkspace,
      planCode: "FREE_PERSONAL",
    },
    { ipAddress: expect.any(String) },
  );
});

test("rejects unknown fields in the plan selection request", async () => {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.auth = { userId: "user-1" };
    req.workspace = { id: "workspace-1", type: "PERSONAL", role: "OWNER" };
    next();
  });
  app.use(router);
  app.use((error, _req, res, _next) =>
    res.status(error.statusCode || 500).json({ error: error.code }),
  );

  await request(app)
    .put("/current/plan")
    .send({ planCode: "FREE_PERSONAL", workspaceId: "spoofed" })
    .expect(422, { error: "VALIDATION_ERROR" });
  expect(workspaceService.selectPlan).not.toHaveBeenCalled();
});
