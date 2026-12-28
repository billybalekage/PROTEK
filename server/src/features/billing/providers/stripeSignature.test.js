"use strict";

const crypto = require("crypto");
const { verifyStripeSignature } = require("./stripeSignature");

const SECRET = "whsec_test_secret_for_signature_validation";

const createSignature = (rawBody, timestamp) => {
  const signedPayload = `${timestamp}.${rawBody.toString("utf8")}`;
  const signature = crypto
    .createHmac("sha256", SECRET)
    .update(signedPayload)
    .digest("hex");
  return `t=${timestamp},v1=${signature}`;
};

describe("Stripe webhook signature verification", () => {
  test("accepts a valid signature over the exact raw body", () => {
    const rawBody = Buffer.from('{"id":"evt_1"}');
    const timestamp = 1_800_000_000;

    expect(
      verifyStripeSignature(rawBody, createSignature(rawBody, timestamp), SECRET, {
        now: timestamp * 1000,
      }),
    ).toBe(true);
  });

  test("rejects a changed body, missing signature, and stale timestamp", () => {
    const rawBody = Buffer.from('{"id":"evt_1"}');
    const timestamp = 1_800_000_000;
    const signature = createSignature(rawBody, timestamp);

    expect(
      verifyStripeSignature(
        Buffer.from('{"id":"evt_2"}'),
        signature,
        SECRET,
        { now: timestamp * 1000 },
      ),
    ).toBe(false);
    expect(verifyStripeSignature(rawBody, null, SECRET)).toBe(false);
    expect(
      verifyStripeSignature(rawBody, signature, SECRET, {
        now: (timestamp + 301) * 1000,
      }),
    ).toBe(false);
  });
});
