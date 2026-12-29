import { describe, expect, it } from "vitest"

import { isWorkspaceId } from "@/features/workspace/workspace-id"

describe("workspace ID validation", () => {
  it("accepts UUIDs used by the API", () => {
    expect(isWorkspaceId("00000000-0000-4000-8000-000000000001")).toBe(true)
  })

  it("rejects stale non-UUID persisted values", () => {
    expect(isWorkspaceId("workspace-1")).toBe(false)
    expect(isWorkspaceId(null)).toBe(false)
  })
})
