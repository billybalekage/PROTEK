"use strict";

const crypto = require("crypto");

const DEFAULT_TOLERANCE_SECONDS = 300;

const verifyStripeSignature = (
  rawBody,
  signatureHeader,
  secret,
  { now = Date.now(), toleranceSeconds = DEFAULT_TOLERANCE_SECONDS } = {},
) => {
  if (
    !Buffer.isBuffer(rawBody) ||
    typeof signatureHeader !== "string" ||
    !secret
  ) {
    return false;
  }

  const fields = signatureHeader.split(",").map((part) => part.split("=", 2));
  const timestamp = fields.find(([key]) => key === "t")?.[1];
  const signatures = fields
    .filter(([key]) => key === "v1")
    .map(([, value]) => value)
    .filter((value) => /^[a-f\d]{64}$/i.test(value || ""));

  if (!/^\d+$/.test(timestamp || "") || signatures.length === 0) return false;

  const timestampSeconds = Number(timestamp);
  const nowSeconds = Math.floor(now / 1000);
  if (
    !Number.isSafeInteger(timestampSeconds) ||
    Math.abs(nowSeconds - timestampSeconds) > toleranceSeconds
  ) {
    return false;
  }

  const signedPayload = Buffer.concat([
    Buffer.from(`${timestamp}.`, "utf8"),
    rawBody,
  ]);
  const expected = crypto
    .createHmac("sha256", secret)
    .update(signedPayload)
    .digest();

  return signatures.some((signature) => {
    const received = Buffer.from(signature, "hex");
    return (
      received.length === expected.length &&
      crypto.timingSafeEqual(received, expected)
    );
  });
};

module.exports = { verifyStripeSignature };
