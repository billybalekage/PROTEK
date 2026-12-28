import { http } from "@/lib/http"

export const getCurrentWorkspaceContext = async ({
  skipWorkspaceHeader = false,
} = {}) => {
  const response = await http.get("/workspaces/current/entitlements", {
    skipWorkspaceHeader,
  })
  return response.data?.data
}
