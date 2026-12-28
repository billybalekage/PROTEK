"use strict";

const express = require("express");
const request = require("supertest");

jest.mock("../controllers/project.controller", () => ({
  list: (_req, res) => res.status(200).json({ data: [] }),
  create: (_req, res) => res.status(201).json({ data: { id: "project-1" } }),
}));

const router = require("./project.routes");

const appForRole = (role) => {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.auth = { userId: "user-1" };
    req.org = { role };
    next();
  });
  app.use(router);
  return app;
};

test("a workspace entitlement does not grant a READER project-write role", async () => {
  await request(appForRole("READER"))
    .post("/")
    .send({ name: "Projet", type: "RESIDENTIAL" })
    .expect(403);
});

test("a project-writer role can reach creation independently of plan entitlements", async () => {
  await request(appForRole("TECHNICIAN"))
    .post("/")
    .send({ name: "Projet", type: "RESIDENTIAL" })
    .expect(201);
});

test("project readers can access the active workspace's project list", async () => {
  await request(appForRole("READER")).get("/").expect(200, { data: [] });
});
