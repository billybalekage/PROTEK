import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/lib/http", () => ({
  http: {
    get: vi.fn(),
  },
}))

import { http } from "@/lib/http"
import { getCurrentWorkspaceContext } from "@/features/workspace/api/workspace.api"

describe("workspace API", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("loads the current workspace context and entitlements", async () => {
    const context = {
      workspaces: [{ id: "personal-1", type: "PERSONAL" }],
      activeWorkspace: { id: "personal-1", type: "PERSONAL" },
      entitlements: { max_projects: 3 },
      usage: { projects: { used: 0, limit: 3 } },
    }
    http.get.mockResolvedValue({ data: { data: context } })

    await expect(getCurrentWorkspaceContext()).resolves.toEqual(context)
    expect(http.get).toHaveBeenCalledWith(
      "/workspaces/current/entitlements",
      { skipWorkspaceHeader: false },
    )
  })
})
