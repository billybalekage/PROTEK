"use strict";

jest.mock("../../../shared/infra/mailer", () => ({
  send: jest.fn(),
}));
jest.mock("../../../config/logger", () => ({
  error: jest.fn(),
}));

const mailer = require("../../../shared/infra/mailer");
const service = require("../services/organizationMailer.service");

beforeEach(() => {
  jest.clearAllMocks();
  mailer.send.mockResolvedValue(undefined);
});

test("dispatches an organization invitation through the shared mailer", async () => {
  await service.sendInvitation({
    email: "member@example.cd",
    organizationName: "Kivu Énergie",
    invitationId: "invitation-1",
    token: "opaque-token",
  });

  expect(mailer.send).toHaveBeenCalledWith(
    expect.objectContaining({
      to: "member@example.cd",
      subject: expect.stringContaining("Kivu Énergie"),
      html: expect.any(String),
      text: expect.any(String),
    }),
  );
});
