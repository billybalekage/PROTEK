"use strict";

const express = require("express");
const request = require("supertest");

jest.mock("../services/workspace.service");

const workspaceService = require("../services/workspace.service");
const router = require("./workspace.routes");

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
