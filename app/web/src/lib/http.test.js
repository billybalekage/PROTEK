import { beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  getAccessToken: vi.fn(),
  clearAccessToken: vi.fn(),
  setAccessToken: vi.fn(),
  workspaceId: null,
  notifyError: vi.fn(),
  notifySuccess: vi.fn(),
}))

vi.mock("@/lib/store", () => ({
  getAccessToken: mocks.getAccessToken,
  clearAccessToken: mocks.clearAccessToken,
  setAccessToken: mocks.setAccessToken,
}))

vi.mock("@/features/workspace/workspace.store", () => ({
  useWorkspaceStore: {
    getState: () => ({ currentWorkspaceId: mocks.workspaceId }),
  },
}))

vi.mock("@/lib/notifications", () => ({
  notifyError: mocks.notifyError,
  notifySuccess: mocks.notifySuccess,
}))

import { http } from "@/lib/http"

const captureAdapter = async (config) => ({
  data: {},
  status: 200,
  statusText: "OK",
  headers: {},
  config,
})

describe("workspace API header", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getAccessToken.mockReturnValue("access-token")
    mocks.workspaceId = "00000000-0000-4000-8000-000000000001"
  })

  it("adds X-Workspace-Id to authenticated API requests", async () => {
    const response = await http.get("/projects", { adapter: captureAdapter })

    expect(response.config.headers.get("X-Workspace-Id")).toBe(
      "00000000-0000-4000-8000-000000000001",
    )
  })

  it("omits a malformed persisted workspace ID", async () => {
    mocks.workspaceId = "workspace-1"

    const response = await http.get("/projects", { adapter: captureAdapter })

    expect(response.config.headers.get("X-Workspace-Id")).toBeUndefined()
  })

  it("omits X-Workspace-Id for the personal-workspace fallback request", async () => {
    const response = await http.get("/workspaces/current/entitlements", {
      adapter: captureAdapter,
      skipWorkspaceHeader: true,
    })

    expect(response.config.headers.get("X-Workspace-Id")).toBeUndefined()
  })

  it("does not send a persisted workspace header without authentication", async () => {
    mocks.getAccessToken.mockReturnValue(null)

    const response = await http.get("/auth/login", { adapter: captureAdapter })

    expect(response.config.headers.get("X-Workspace-Id")).toBeUndefined()
  })
})
