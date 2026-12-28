"use strict";

const { z } = require("zod");

const create = z.object({
  body: z
    .object({
      name: z.string().trim().min(2).max(150),
      description: z.string().trim().max(2000).optional(),
      type: z.enum(["RESIDENTIAL", "INDUSTRIAL", "SOLAR"]),
    })
    .strict(),
});

module.exports = { create };
