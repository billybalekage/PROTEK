"use strict";

const router = require("express").Router();
const workspace = require("../controllers/workspace.controller");
const validate = require("../../../shared/middleware/validate");
const validators = require("../validators/workspace.validators");

router.get("/current/entitlements", workspace.currentEntitlements);
router.get("/current/plans", workspace.listPlans);
router.put(
  "/current/plan",
  validate(validators.selectPlan),
  workspace.selectPlan,
);

module.exports = router;
