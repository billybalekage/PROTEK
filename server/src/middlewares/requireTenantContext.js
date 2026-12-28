"use strict";

const { z } = require("zod");
const {
  ForbiddenError,
  TokenInvalidError,
} = require("../shared/errors/auth.error");
const { BadRequestError } = require("../shared/errors/http.errors");
const workspaceRepository = require("../features/workspaces/repositories/workspace.repository");

const workspaceIdSchema = z.string().uuid();
const WORKSPACE_HEADER = "x-workspace-id";
const ORGANIZATION_HEADER = "x-organization-id";

const parseHeaderId = (value, headerName) => {
  if (typeof value !== "string") {
    throw new BadRequestError(`L'en-tête ${headerName} doit être un UUID.`);
  }
  const parsed = workspaceIdSchema.safeParse(value.trim());
  if (!parsed.success) {
    throw new BadRequestError(`L'identifiant de ${headerName} est invalide.`);
  }
  return parsed.data;
};

const isWriteMethod = (method) =>
  !["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase());

async function resolveMembership(req, userId) {
  const rawWorkspaceId = req.get(WORKSPACE_HEADER);
  const rawOrganizationId = req.get(ORGANIZATION_HEADER);
  const hasWorkspaceHeader =
    rawWorkspaceId !== undefined && rawWorkspaceId !== null;
  const hasOrganizationHeader =
    rawOrganizationId !== undefined && rawOrganizationId !== null;
  const workspaceId = hasWorkspaceHeader
    ? parseHeaderId(rawWorkspaceId, "X-Workspace-Id")
    : null;
  let organizationId = hasOrganizationHeader
    ? parseHeaderId(rawOrganizationId, "X-Organization-Id")
    : null;

  if (workspaceId && organizationId) {
    const organization = await workspaceRepository.findWorkspaceIdByOrganizationId(
      organizationId,
    );
    if (!organization?.workspaceId || organization.workspaceId !== workspaceId) {
      throw new BadRequestError(
        "X-Workspace-Id et X-Organization-Id désignent des espaces différents.",
      );
    }
  }

  if (
    !hasWorkspaceHeader &&
    !hasOrganizationHeader &&
    req.params?.organizationId
  ) {
    organizationId = parseHeaderId(
      req.params.organizationId,
      "organizationId",
    );
  }

  if (workspaceId || organizationId) {
    let targetWorkspaceId = workspaceId;
    if (!targetWorkspaceId) {
      const organization =
        await workspaceRepository.findWorkspaceIdByOrganizationId(
          organizationId,
        );
      targetWorkspaceId = organization?.workspaceId;
      if (!targetWorkspaceId) {
        throw new ForbiddenError(
          "Cette organisation n'est liée à aucun workspace accessible.",
        );
      }
    }

    const membership = await workspaceRepository.findActiveMembership(
      userId,
      targetWorkspaceId,
    );
    if (!membership) {
      throw new ForbiddenError(
        "Vous n'avez pas d'adhésion active à ce workspace.",
      );
    }
    return membership;
  }

  const personalMemberships =
    await workspaceRepository.findActivePersonalMemberships(userId);
  if (personalMemberships.length !== 1) {
    if (personalMemberships.length === 0) {
      throw new ForbiddenError(
        "Aucun workspace personnel actif n'est associé à cet utilisateur.",
      );
    }
    throw new BadRequestError(
      "Précisez X-Workspace-Id : plusieurs workspaces personnels sont associés à cet utilisateur.",
    );
  }
  return personalMemberships[0];
}

async function requireTenantContext(req, _res, next) {
  try {
    const auth = req.auth || req.user;
    const userId = auth?.userId || auth?.id;
    if (!userId) throw new TokenInvalidError("Authentification requise.");

    if (
      req.body &&
      Object.prototype.hasOwnProperty.call(req.body, "workspaceId")
    ) {
      throw new BadRequestError(
        "workspaceId doit être déterminé par le contexte authentifié, pas par le corps de la requête.",
      );
    }

    const membership = await resolveMembership(req, userId);
    const workspace = membership.workspace;
    const organizationStatus = workspace.organization?.status;
    if (
      workspace.status === "SUSPENDED" ||
      organizationStatus === "DELETED"
    ) {
      throw new ForbiddenError("Ce workspace n'est plus accessible.");
    }
    if (
      isWriteMethod(req.method) &&
      (workspace.status === "READ_ONLY" ||
        ["SUSPENDED", "DELETION_PENDING"].includes(organizationStatus))
    ) {
      throw new ForbiddenError("Ce workspace est en lecture seule.");
    }

    req.workspace = { ...workspace, role: membership.role };
    req.organization = workspace.organization
      ? { ...workspace.organization, role: membership.role }
      : null;
    req.org = req.organization
      ? { id: req.organization.id, role: membership.role }
      : null;
    req.tenant = {
      userId,
      workspaceId: workspace.id,
      orgId: workspace.organization?.id ?? null,
    };
    return next();
  } catch (error) {
    return next(error);
  }
}

function requireOrganizationWorkspaceMatch(req, _res, next) {
  if (
    req.workspace?.type !== "ORGANIZATION" ||
    req.workspace.organization?.id !== req.params.organizationId
  ) {
    return next(
      new ForbiddenError(
        "Le workspace actif ne correspond pas à cette organisation.",
      ),
    );
  }
  return next();
}

module.exports = requireTenantContext;
module.exports.requireOrganizationWorkspaceMatch =
  requireOrganizationWorkspaceMatch;
