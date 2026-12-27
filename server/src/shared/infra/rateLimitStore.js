"use strict";

const Redis = require("ioredis");
const { RedisStore } = require("rate-limit-redis");
const { env } = require("../../config/env");

const createRateLimitStore = () => {
  if (!env.redisUrl) return undefined;
  const client = new Redis(env.redisUrl, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
  });
  return new RedisStore({
    sendCommand: (...args) => client.call(...args),
  });
};

module.exports = { createRateLimitStore };
