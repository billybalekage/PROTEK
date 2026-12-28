import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { needsOrganization } from "@/features/organizations/onboarding"

describe("enterprise onboarding workspace detection", () => {
  beforeEach(() => {
    vi.stubGlobal("sessionStorage", {
      getItem: vi.fn(() => null),
      setItem: vi.fn(),
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it("keeps onboarding required when only a PERSONAL workspace exists", () => {
    expect(
      needsOrganization(
        { id: "user-1", accountType: "ENTERPRISE", hasOrganization: true },
        [{ id: "personal-1", type: "PERSONAL" }],
      ),
    ).toBe(true)
  })

  it("considers onboarding complete only when an ORGANIZATION workspace exists", () => {
    expect(
      needsOrganization(
        { id: "user-1", accountType: "ENTERPRISE", hasOrganization: false },
        [
          { id: "personal-1", type: "PERSONAL" },
          { id: "workspace-1", type: "ORGANIZATION" },
        ],
      ),
    ).toBe(false)
  })

  it("does not require organization onboarding for PERSONAL accounts", () => {
    expect(
      needsOrganization(
        { id: "user-1", accountType: "PERSONAL" },
        [{ id: "personal-1", type: "PERSONAL" }],
      ),
    ).toBe(false)
  })
})
