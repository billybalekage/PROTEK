import { http } from "@/lib/http"

export const createOrganization = async (data) => {
  const response = await http.post("/organizations", data)
  return response.data?.data
}
