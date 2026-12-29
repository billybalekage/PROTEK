"use strict";

const { isAllowedOrigin } = require("./corsPolicy");

const allowedOrigins = ["http://localhost:5173"];

test("allows configured origins and requests without an Origin header", () => {
  expect(isAllowedOrigin("http://localhost:5173", { allowedOrigins })).toBe(
    true,
  );
  expect(isAllowedOrigin(undefined, { allowedOrigins })).toBe(true);
});

test("allows loopback origins on dynamic ports only in development", () => {
  expect(
    isAllowedOrigin("http://127.0.0.1:5174", {
      allowedOrigins,
      isDevelopment: true,
    }),
  ).toBe(true);
  expect(
    isAllowedOrigin("http://[::1]:4173", {
      allowedOrigins,
      isDevelopment: true,
    }),
  ).toBe(true);
  expect(
    isAllowedOrigin("http://localhost:5174", {
      allowedOrigins,
      isDevelopment: false,
    }),
  ).toBe(false);
  expect(
    isAllowedOrigin("https://localhost:5174", {
      allowedOrigins,
      isDevelopment: true,
    }),
  ).toBe(false);
});

test("does not allow arbitrary origins in development", () => {
  expect(
    isAllowedOrigin("https://evil.example", {
      allowedOrigins,
      isDevelopment: true,
    }),
  ).toBe(false);
});
