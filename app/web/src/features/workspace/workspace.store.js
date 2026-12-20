import { create } from "zustand"
import { persist } from "zustand/middleware"

import { workspaces } from "@/mocks/workspace.mock"

// Espace de travail actif (personnel ou organisation).
// persist : on le retrouve après un rechargement de la page.
export const useWorkspaceStore = create(
  persist(
    (set) => ({
      currentWorkspaceId: workspaces[0].id,
      setCurrentWorkspace: (id) => set({ currentWorkspaceId: id }),
    }),
    { name: "protek-workspace" }
  )
)

export function useCurrentWorkspace() {
  const id = useWorkspaceStore((s) => s.currentWorkspaceId)
  return workspaces.find((w) => w.id === id) ?? workspaces[0]
}