"use strict";

const OWNER = "OWNER";
const ORG_ADMIN = "ORG_ADMIN";
const ING_ELECTRICIAN = "ING_ELECTRICIAN";
const TECHNICIAN = "TECHNICIAN";
const READER = "READER";

const ALL_ROLES = [OWNER, ORG_ADMIN, ING_ELECTRICIAN, TECHNICIAN, READER];
const WRITERS = [OWNER, ORG_ADMIN, ING_ELECTRICIAN, TECHNICIAN];

const PERMISSIONS = Object.freeze({
  "org:manage": { roles: [OWNER, ORG_ADMIN], orgOnly: true },
  "project:read": { roles: ALL_ROLES },
  "project:write": { roles: WRITERS },
  "circuit:write": { roles: WRITERS },
  "calculation:run": { roles: [OWNER, ORG_ADMIN, ING_ELECTRICIAN] },
  "report:generate": {
    roles: [OWNER, ORG_ADMIN, ING_ELECTRICIAN, READER],
  },
});

const isKnownPermission = (permission) =>
  Object.prototype.hasOwnProperty.call(PERMISSIONS, permission);

const canInOrg = (role, permission) =>
  isKnownPermission(permission) && PERMISSIONS[permission].roles.includes(role);

const canInPersonalSpace = (permission) =>
  isKnownPermission(permission) && !PERMISSIONS[permission].orgOnly;

module.exports = {
  PERMISSIONS,
  isKnownPermission,
  canInOrg,
  canInPersonalSpace,
};
