const express = require("express");
const { authenticate } = require("../shared/middleware/authenticate");
const requireTenantContext = require("../middlewares/requireTenantContext");

const apiRouter = express.Router();

apiRouter.use("/auth", require("../features/auth/routes/auth.routes"));

apiRouter.use(
  "/organizations",
  require("../features/organizations/routes/organization.routes"),
);

apiRouter.use("/projects", authenticate, requireTenantContext);

module.exports = apiRouter;
