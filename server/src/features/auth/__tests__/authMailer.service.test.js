"use strict";

jest.mock("../../../shared/infra/mailer", () => ({
  send: jest.fn(),
}));
jest.mock("../../../config/logger", () => ({
  error: jest.fn(),
}));

const mailer = require("../../../shared/infra/mailer");
const service = require("../services/authMailer.service");

const user = {
  email: "user@example.cd",
  fullName: "Jean Kabila",
};

beforeEach(() => {
  jest.clearAllMocks();
  mailer.send.mockResolvedValue(undefined);
});

test("dispatches every authentication email through the shared mailer", async () => {
  await service.sendEmailVerification(user, { code: "123456" });
  await service.sendPasswordReset(user, { code: "123456" });
  await service.sendAccountAlreadyExists(user);
  await service.sendPasswordChanged(user);
  await service.sendNewDeviceLogin(user, {
    userAgent: "Postman",
    ipAddress: "127.0.0.1",
    at: new Date("2026-12-21T10:00:00Z"),
  });
  await service.sendEmailChangeCode(
    { fullName: user.fullName, newEmail: "new@example.cd" },
    { code: "123456" },
  );
  await service.sendEmailChanged(
    { fullName: user.fullName, email: user.email },
    { newEmail: "new@example.cd" },
  );
  await service.sendTwoFactorCode(user, {
    code: "123456",
    enrollment: true,
  });
  await service.sendTwoFactorDisabled(user);

  expect(mailer.send).toHaveBeenCalledTimes(9);
  expect(mailer.send).toHaveBeenCalledWith(
    expect.objectContaining({
      to: user.email,
      subject: expect.any(String),
      html: expect.any(String),
      text: expect.any(String),
    }),
  );
});
