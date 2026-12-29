import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/lib/http", () => ({
  http: {
    get: vi.fn(),
    put: vi.fn(),
  },
}))

import { http } from "@/lib/http"
import {
  getCurrentWorkspaceContext,
  getPlans,
  selectPlan,
} from "@/features/workspace/api/workspace.api"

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

  it("loads available plans for the active workspace", async () => {
    const plans = [{ code: "FREE_PERSONAL" }]
    http.get.mockResolvedValue({ data: { data: plans } })

    await expect(getPlans()).resolves.toEqual(plans)
    expect(http.get).toHaveBeenCalledWith("/workspaces/current/plans")
  })

  it("submits a plan selection to the server", async () => {
    const selection = { planCode: "FREE_PERSONAL", paymentRequired: false }
    http.put.mockResolvedValue({ data: { data: selection } })

    await expect(selectPlan("FREE_PERSONAL")).resolves.toEqual(selection)
    expect(http.put).toHaveBeenCalledWith("/workspaces/current/plan", {
      planCode: "FREE_PERSONAL",
    })
  })
})
