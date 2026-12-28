"use strict";

const { prisma } = require("../../config/db");

const runInTransaction = (fn, options = {}) =>
  prisma.$transaction(fn, { maxWait: 5000, timeout: 10000, ...options });

const wait = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

const runInSerializableTransaction = async (fn) => {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await prisma.$transaction(fn, {
        maxWait: 5000,
        timeout: 10000,
        isolationLevel: "Serializable",
      });
    } catch (error) {
      if (error.code !== "P2034" || attempt >= 2) throw error;
      await wait(10 * 2 ** attempt);
    }
  }
};

module.exports = {
  prisma,
  runInTransaction,
  runInSerializableTransaction,
};
