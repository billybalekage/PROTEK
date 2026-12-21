"use strict";

const organizationService = require("./services/organization.service");
const membershipRepository = require("./repositories/membership.repository");

module.exports = {
  createOrganization: organizationService.create,
  getMembership: (userId, organizationId) =>
    membershipRepository.findByUserAndOrg(userId, organizationId),
};
