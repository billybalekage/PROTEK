"use strict";

const mockVerifyIdToken = jest.fn();
jest.mock("google-auth-library", () => ({
  OAuth2Client: jest.fn().mockImplementation(() => ({
    verifyIdToken: mockVerifyIdToken,
  })),
}));

process.env.GOOGLE_CLIENT_ID = "protek-google-client";

const { OAuth2Client } = require("google-auth-library");
const { verifyIdToken } = require("../providers/google.provider");

beforeEach(() => {
  mockVerifyIdToken.mockReset();
});

test("verifies the token audience and requires a verified Google email", async () => {
  mockVerifyIdToken.mockResolvedValue({
    getPayload: () => ({
      sub: "google-subject",
      email: "jean@example.cd",
      email_verified: true,
      name: "Jean Kabila",
    }),
  });

  await expect(verifyIdToken("signed-google-id-token")).resolves.toEqual({
    googleId: "google-subject",
    email: "jean@example.cd",
    fullName: "Jean Kabila",
  });
  expect(OAuth2Client).toHaveBeenCalledWith("protek-google-client");
  expect(mockVerifyIdToken).toHaveBeenCalledWith({
    idToken: "signed-google-id-token",
    audience: "protek-google-client",
  });
});

test("rejects Google identities whose email is not verified", async () => {
  mockVerifyIdToken.mockResolvedValue({
    getPayload: () => ({
      sub: "google-subject",
      email: "jean@example.cd",
      email_verified: false,
    }),
  });

  await expect(verifyIdToken("signed-google-id-token")).rejects.toMatchObject({
    code: "TOKEN_INVALID",
  });
});

test("rejects malformed or forged Google tokens", async () => {
  mockVerifyIdToken.mockRejectedValue(new Error("invalid signature"));

  await expect(verifyIdToken("bad-token")).rejects.toMatchObject({
    code: "TOKEN_INVALID",
  });
});
