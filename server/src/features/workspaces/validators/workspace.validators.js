"use strict";

const { z } = require("zod");

const selectPlan = z.object({
  body: z.object({ planCode: z.string().trim().min(1).max(50) }).strict(),
});

module.exports = { selectPlan };
