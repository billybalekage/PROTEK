import { http } from "@/lib/http"

export const getCurrentWorkspaceContext = async ({
  skipWorkspaceHeader = false,
} = {}) => {
  const response = await http.get("/workspaces/current/entitlements", {
    skipWorkspaceHeader,
  })
  return response.data?.data
}

export const getPlans = async () => {
  const response = await http.get("/workspaces/current/plans")
  return response.data?.data
}

export const selectPlan = async (planCode) => {
  const response = await http.put("/workspaces/current/plan", { planCode })
  return response.data?.data
}
