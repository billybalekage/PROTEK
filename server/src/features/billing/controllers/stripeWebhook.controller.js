"use strict";

const { env } = require("../../../config/env");
const { OperationalError } = require("../../../shared/errors/errors");
const { verifyStripeSignature } = require("../providers/stripeSignature");
const stripeWebhookService = require("../services/stripeWebhook.service");

const handleStripeWebhook = async (req, res, next) => {
  if (!env.stripeWebhookSecret) {
    return next(new OperationalError("WEBHOOK_NOT_CONFIGURED"));
  }

  const signature = req.get("stripe-signature");
  if (
    !verifyStripeSignature(req.rawBody, signature, env.stripeWebhookSecret)
  ) {
    return next(new OperationalError("INVALID_WEBHOOK_SIGNATURE"));
  }

  let event;
  try {
    event = JSON.parse(req.rawBody.toString("utf8"));
  } catch {
    return next(new OperationalError("INVALID_JSON"));
  }

  try {
    const result = await stripeWebhookService.processStripeEvent(event);
    return res.status(200).json({
      success: true,
      data: { received: true, ...result },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = { handleStripeWebhook };
