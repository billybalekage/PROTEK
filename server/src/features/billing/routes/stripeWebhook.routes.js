"use strict";

const express = require("express");
const { env } = require("../../../config/env");
const { handleStripeWebhook } = require("../controllers/stripeWebhook.controller");

const router = express.Router();
const captureRawBody = (req, res, next) => {
  req.rawBody = req.body;
  next();
};

router.post(
  "/billing/webhooks/stripe",
  express.raw({ type: "application/json", limit: env.bodyLimit }),
  captureRawBody,
  handleStripeWebhook,
);

module.exports = router;
