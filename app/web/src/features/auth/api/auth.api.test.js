import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/lib/http", () => ({
  http: {
    request: vi.fn(),
  },
}))

vi.mock("@/lib/store", () => ({
  clearAccessToken: vi.fn(),
  setAccessToken: vi.fn(),
}))

import { http } from "@/lib/http"
import { verifyEmail } from "@/features/auth/api/auth.api"

describe("auth API verification", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("uses POST to verify an email", async () => {
    http.request.mockResolvedValue({ data: { data: { status: "VERIFIED" } } })

    await verifyEmail({
      email: "user@example.com",
      code: "123456",
      currentPassword: "SecretPassword1",
    })

    expect(http.request).toHaveBeenCalledWith({
      method: "post",
      url: "/auth/verify-email",
      data: {
        email: "user@example.com",
        code: "123456",
        currentPassword: "SecretPassword1",
      },
    })
  })
})
