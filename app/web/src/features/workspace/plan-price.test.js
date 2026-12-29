import { describe, expect, it } from "vitest"

import { formatPlanPrice } from "@/features/workspace/plan-price"

describe("formatPlanPrice", () => {
  it("shows free plans without a billing interval", () => {
    expect(
      formatPlanPrice({
        code: "FREE_PERSONAL",
        price: 0,
        currency: "USD",
        billingInterval: "MONTHLY",
      }),
    ).toBe("Gratuit")
  })

  it.each([
    ["MONTHLY", "par mois"],
    ["YEARLY", "par an"],
    ["ONE_TIME", "paiement unique"],
  ])("formats %s billing as %s", (billingInterval, label) => {
    expect(
      formatPlanPrice({
        code: "PRO_PERSONAL",
        price: 12,
        currency: "USD",
        billingInterval,
      }),
    ).toBe(`12 USD · ${label}`)
  })

  it("keeps a safe fallback for an unknown interval", () => {
    expect(
      formatPlanPrice({
        code: "PRO_PERSONAL",
        price: 12,
        currency: "USD",
        billingInterval: null,
      }),
    ).toBe("12 USD")
  })
})
