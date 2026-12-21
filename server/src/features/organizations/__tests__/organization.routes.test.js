"use strict";

const express = require("express");
const request = require("supertest");

const mockPassthrough = (_req, _res, next) => next();
const mockHandler = (statusCode, data) => (_req, res) =>
  res.status(statusCode).json({ data });

jest.mock("../../../shared/middleware/authenticate", () => ({
  authenticate: mockPassthrough,
}));
jest.mock("../../../shared/middleware/validate", () => () => mockPassthrough);
jest.mock("../controllers/organization.controller", () => ({
  create: mockHandler(201, {
    organization: { id: "org-1", name: "Kivu Énergie" },
    role: "OWNER",
  }),
}));

const router = require("../routes/organization.routes");

const app = express();
app.use(express.json());
app.use("/organizations", router);

test("mounts the organization creation endpoint", async () => {
  await request(app)
    .post("/organizations")
    .send({
      name: "Kivu Énergie",
      country: "RDC",
      city: "Goma",
      sector: "ELECTRICAL_INSTALLATION",
      teamSize: "ONE_TO_TWO",
    })
    .expect(201, {
      data: {
        organization: { id: "org-1", name: "Kivu Énergie" },
        role: "OWNER",
      },
    });
});
