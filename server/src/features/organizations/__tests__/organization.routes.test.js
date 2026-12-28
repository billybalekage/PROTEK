"use strict";

const express = require("express");
const request = require("supertest");

const mockPassthrough = (_req, _res, next) => next();
const mockHandler = (statusCode, data) => (_req, res) =>
  res.status(statusCode).json({ data });

jest.mock("../../../shared/middleware/authenticate", () => ({
  authenticate: mockPassthrough,
}));
jest.mock("../../../middlewares/requireTenantContext", () => {
  mockPassthrough.requireOrganizationWorkspaceMatch = mockPassthrough;
  return mockPassthrough;
});
jest.mock("../../../shared/middleware/validate", () => () => mockPassthrough);
jest.mock("../controllers/organization.controller", () => ({
  create: mockHandler(201, {
    organization: { id: "org-1", name: "Kivu Énergie" },
    role: "OWNER",
  }),
  getOrganization: mockHandler(200, {}),
  submitKyc: mockHandler(201, {}),
  decideKyc: mockHandler(200, {}),
  suspend: mockHandler(200, {}),
  reactivate: mockHandler(200, {}),
  contestSuspension: mockHandler(201, {}),
  respondAppeal: mockHandler(200, {}),
  requestDeletionCode: mockHandler(200, {}),
  requestDeletion: mockHandler(200, {}),
  cancelDeletion: mockHandler(200, {}),
  purgeExpired: mockHandler(200, {}),
  forceDelete: mockHandler(200, {}),
  invite: mockHandler(201, {}),
  acceptInvitation: mockHandler(200, {}),
  changeRole: mockHandler(200, {}),
  removeMember: mockHandler(200, {}),
  blockMember: mockHandler(200, {}),
  reassignProjects: mockHandler(200, {}),
  transferOwner: mockHandler(200, {}),
  adminTransferOwner: mockHandler(200, {}),
  updateSettings: mockHandler(200, {}),
  createNetworkProfile: mockHandler(201, {}),
  createCatalog: mockHandler(201, {}),
  changeValidation: mockHandler(200, {}),
  updateSubscription: mockHandler(200, {}),
  createInvoice: mockHandler(201, {}),
  remindInvoice: mockHandler(200, {}),
  getBillingStatus: mockHandler(200, {}),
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
