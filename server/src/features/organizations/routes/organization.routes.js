const router = require("express").Router();
const validate = require("../../../shared/middleware/validate");
const { authenticate } = require("../../../shared/middleware/authenticate");
const validators = require("../validators/organization.validators");
const organization = require("../controllers/organization.controller");

router.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

router.post(
  "/",
  authenticate,
  validate(validators.create),
  organization.create,
);

module.exports = router;
