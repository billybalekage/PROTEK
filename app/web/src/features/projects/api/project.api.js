import { http } from "@/lib/http"

export const listProjects = async () => {
  const response = await http.get("/projects")
  return response.data?.data ?? []
}
