"use strict";

jest.mock("../../../config/env", () => ({
  env: {
    stripeWebhookSecret: "whsec_route_test_secret",
    bodyLimit: "1mb",
  },
}));
jest.mock("../services/stripeWebhook.service", () => ({
  processStripeEvent: jest.fn(),
}));

const crypto = require("crypto");
const express = require("express");
const request = require("supertest");
const { processStripeEvent } = require("../services/stripeWebhook.service");
const router = require("./stripeWebhook.routes");

const SECRET = "whsec_route_test_secret";
const app = express();
app.use(router);
app.use((error, req, res, next) => {
  res.status(error.statusCode || 500).json({ error: { code: error.code } });
});

const sign = (rawBody) => {
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = crypto
    .createHmac("sha256", SECRET)
    .update(`${timestamp}.${rawBody}`)
    .digest("hex");
  return `t=${timestamp},v1=${signature}`;
};

describe("Stripe webhook endpoint", () => {
  beforeEach(() => {
    processStripeEvent.mockReset();
    processStripeEvent.mockResolvedValue({ duplicate: false, handled: true });
  });

  test("rejects an invalid signature before dispatching the event", async () => {
    await request(app)
      .post("/billing/webhooks/stripe")
      .set("Content-Type", "application/json")
      .set("stripe-signature", "t=1,v1=invalid")
      .send('{"id":"evt_invalid","type":"customer.subscription.updated"}')
      .expect(400)
      .expect(({ body }) =>
        expect(body.error.code).toBe("INVALID_WEBHOOK_SIGNATURE"),
      );

    expect(processStripeEvent).not.toHaveBeenCalled();
  });

  test("passes the verified raw JSON event to the idempotent processor", async () => {
    const rawBody = JSON.stringify({
      id: "evt_valid",
      type: "customer.subscription.updated",
      data: { object: { id: "sub_1" } },
    });

    await request(app)
      .post("/billing/webhooks/stripe")
      .set("Content-Type", "application/json")
      .set("stripe-signature", sign(rawBody))
      .send(rawBody)
      .expect(200)
      .expect(({ body }) => {
        expect(body.data).toMatchObject({
          received: true,
          duplicate: false,
          handled: true,
        });
      });

    expect(processStripeEvent).toHaveBeenCalledWith(JSON.parse(rawBody));
  });
});
