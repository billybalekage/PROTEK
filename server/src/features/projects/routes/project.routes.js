"use strict";

const router = require("express").Router();
const { authorize } = require("../../../shared/middleware/authorize");
const validate = require("../../../shared/middleware/validate");
const validators = require("../validators/project.validators");
const project = require("../controllers/project.controller");

router.get("/", authorize("project:read"), project.list);
router.post("/", authorize("project:write"), validate(validators.create), project.create);

module.exports = router;
