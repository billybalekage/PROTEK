"use strict";

const router = require("express").Router();
const workspace = require("../controllers/workspace.controller");

router.get("/current/entitlements", workspace.currentEntitlements);

module.exports = router;
