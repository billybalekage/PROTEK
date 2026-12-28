"use strict";

jest.mock("../features/workspaces/repositories/workspace.repository");

const workspaceRepository = require("../features/workspaces/repositories/workspace.repository");
const { ForbiddenError } = require("../shared/errors/auth.error");
const { BadRequestError } = require("../shared/errors/http.errors");
const requireTenantContext = require("./requireTenantContext");

const organizationId = "00000000-0000-4000-8000-000000000001";
const workspacePersonalId = "00000000-0000-4000-8000-000000000002";
const workspaceOrganizationId = "00000000-0000-4000-8000-000000000003";
const organization = {
  id: organizationId,
  name: "Kivu Énergie",
  status: "ACTIVE",
};

const membership = (type, overrides = {}) => ({
  role: type === "PERSONAL" ? "OWNER" : "TECHNICIAN",
  workspace: {
    id:
      type === "PERSONAL"
        ? workspacePersonalId
        : workspaceOrganizationId,
    name: type === "PERSONAL" ? "Espace personnel" : "Kivu Énergie",
    type,
    status: "ACTIVE",
    organization: type === "ORGANIZATION" ? organization : null,
    ...overrides,
  },
});

const makeRequest = ({ headers = {}, body = {}, method = "GET" } = {}) => {
  const normalizedHeaders = Object.fromEntries(
    Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value]),
  );
  return {
    auth: { userId: "user-1" },
    body,
    method,
    params: {},
    get: (name) => normalizedHeaders[name.toLowerCase()],
  };
};

const runMiddleware = async (middleware, req) => {
  const next = jest.fn();
  await middleware(req, {}, next);
  return { next, error: next.mock.calls[0]?.[0] };
};

beforeEach(() => {
  jest.resetAllMocks();
});

test("uses the sole active personal membership when no header is supplied", async () => {
  workspaceRepository.findActivePersonalMemberships.mockResolvedValue([
    membership("PERSONAL"),
  ]);
  const req = makeRequest();

  const { next, error } = await runMiddleware(requireTenantContext, req);

  expect(error).toBeUndefined();
  expect(next).toHaveBeenCalledWith();
  expect(req.workspace).toMatchObject({
    id: workspacePersonalId,
    type: "PERSONAL",
    role: "OWNER",
  });
  expect(req.organization).toBeNull();
  expect(req.tenant).toEqual({
    userId: "user-1",
    workspaceId: workspacePersonalId,
    orgId: null,
  });
});

test("accepts X-Workspace-Id for the user's active personal workspace", async () => {
  workspaceRepository.findActiveMembership.mockResolvedValue(
    membership("PERSONAL"),
  );
  const req = makeRequest({
    headers: { "X-Workspace-Id": workspacePersonalId },
  });

  const { error } = await runMiddleware(requireTenantContext, req);

  expect(error).toBeUndefined();
  expect(workspaceRepository.findActiveMembership).toHaveBeenCalledWith(
    "user-1",
    workspacePersonalId,
  );
  expect(req.workspace.type).toBe("PERSONAL");
  expect(req.organization).toBeNull();
});

test("accepts X-Workspace-Id for an organization with an active membership", async () => {
  workspaceRepository.findActiveMembership.mockResolvedValue(
    membership("ORGANIZATION"),
  );
  const req = makeRequest({
    headers: { "X-Workspace-Id": workspaceOrganizationId },
  });

  const { error } = await runMiddleware(requireTenantContext, req);

  expect(error).toBeUndefined();
  expect(workspaceRepository.findActiveMembership).toHaveBeenCalledWith(
    "user-1",
    workspaceOrganizationId,
  );
  expect(req.workspace).toMatchObject({
    id: workspaceOrganizationId,
    type: "ORGANIZATION",
    status: "ACTIVE",
    role: "TECHNICIAN",
  });
  expect(req.organization).toMatchObject({
    id: organization.id,
    role: "TECHNICIAN",
  });
  expect(req.org).toEqual({ id: organization.id, role: "TECHNICIAN" });
});

test("resolves the legacy organization header to its linked workspace", async () => {
  workspaceRepository.findWorkspaceIdByOrganizationId.mockResolvedValue({
    workspaceId: workspaceOrganizationId,
  });
  workspaceRepository.findActiveMembership.mockResolvedValue(
    membership("ORGANIZATION"),
  );
  const req = makeRequest({
    headers: { "X-Organization-Id": organization.id },
  });

  const { error } = await runMiddleware(requireTenantContext, req);

  expect(error).toBeUndefined();
  expect(workspaceRepository.findActiveMembership).toHaveBeenCalledWith(
    "user-1",
    workspaceOrganizationId,
  );
  expect(req.workspace.id).toBe(workspaceOrganizationId);
});

test("uses an organization route parameter as its scoped context when no header is sent", async () => {
  workspaceRepository.findWorkspaceIdByOrganizationId.mockResolvedValue({
    workspaceId: workspaceOrganizationId,
  });
  workspaceRepository.findActiveMembership.mockResolvedValue(
    membership("ORGANIZATION"),
  );
  const req = makeRequest();
  req.params.organizationId = organization.id;

  const { error } = await runMiddleware(requireTenantContext, req);

  expect(error).toBeUndefined();
  expect(workspaceRepository.findActiveMembership).toHaveBeenCalledWith(
    "user-1",
    workspaceOrganizationId,
  );
  expect(req.workspace.id).toBe(workspaceOrganizationId);
});

test.each(["missing", "blocked"])(
  "denies an organization workspace when membership is %s",
  async () => {
    workspaceRepository.findActiveMembership.mockResolvedValue(null);
    const req = makeRequest({
      headers: { "X-Workspace-Id": workspaceOrganizationId },
    });

    const { error } = await runMiddleware(requireTenantContext, req);

    expect(error).toBeInstanceOf(ForbiddenError);
    expect(error.statusCode).toBe(403);
  },
);

test("does not grant access to another user's workspace", async () => {
  workspaceRepository.findActiveMembership.mockResolvedValue(null);
  const req = makeRequest({
    headers: { "X-Workspace-Id": workspaceOrganizationId },
  });

  const { error } = await runMiddleware(requireTenantContext, req);

  expect(error).toBeInstanceOf(ForbiddenError);
  expect(error.statusCode).toBe(403);
  expect(workspaceRepository.findActiveMembership).toHaveBeenCalledWith(
    "user-1",
    workspaceOrganizationId,
  );
});

test("returns 400 for an invalid workspace identifier", async () => {
  const req = makeRequest({
    headers: { "X-Workspace-Id": "not-a-uuid" },
  });

  const { error } = await runMiddleware(requireTenantContext, req);

  expect(error).toBeInstanceOf(BadRequestError);
  expect(error.statusCode).toBe(400);
  expect(workspaceRepository.findActiveMembership).not.toHaveBeenCalled();
});

test("rejects a workspaceId supplied in the request body", async () => {
  const req = makeRequest({
    body: { workspaceId: workspaceOrganizationId },
    headers: { "X-Workspace-Id": workspacePersonalId },
  });

  const { error } = await runMiddleware(requireTenantContext, req);

  expect(error).toBeInstanceOf(BadRequestError);
  expect(error.statusCode).toBe(400);
  expect(workspaceRepository.findActiveMembership).not.toHaveBeenCalled();
});

test("rejects conflicting workspace and legacy organization headers", async () => {
  workspaceRepository.findWorkspaceIdByOrganizationId.mockResolvedValue({
    workspaceId: "00000000-0000-4000-8000-000000000004",
  });
  const req = makeRequest({
    headers: {
      "X-Workspace-Id": workspaceOrganizationId,
      "X-Organization-Id": organization.id,
    },
  });

  const { error } = await runMiddleware(requireTenantContext, req);

  expect(error).toBeInstanceOf(BadRequestError);
  expect(error.statusCode).toBe(400);
  expect(workspaceRepository.findActiveMembership).not.toHaveBeenCalled();
});

test("rejects a read-only workspace for writes but allows reads", async () => {
  workspaceRepository.findActiveMembership.mockResolvedValue(
    membership("PERSONAL", { status: "READ_ONLY" }),
  );
  const writeReq = makeRequest({
    headers: { "X-Workspace-Id": workspacePersonalId },
    method: "POST",
  });
  const readReq = makeRequest({
    headers: { "X-Workspace-Id": workspacePersonalId },
    method: "GET",
  });

  const writeResult = await runMiddleware(requireTenantContext, writeReq);
  const readResult = await runMiddleware(requireTenantContext, readReq);

  expect(writeResult.error).toBeInstanceOf(ForbiddenError);
  expect(writeResult.error.statusCode).toBe(403);
  expect(readResult.error).toBeUndefined();
});

test("requires organization project operations to use that organization's workspace", async () => {
  const req = makeRequest();
  req.workspace = {
    type: "ORGANIZATION",
    organization: { id: "00000000-0000-4000-8000-000000000005" },
  };

  const { error } = await runMiddleware(
    requireTenantContext.requireOrganizationWorkspaceMatch,
    req,
  );

  expect(error).toBeInstanceOf(ForbiddenError);
  expect(error.statusCode).toBe(403);
});
