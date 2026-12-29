import { create } from "zustand"
import { persist } from "zustand/middleware"

export const useWorkspaceStore = create(
  persist(
    (set) => ({
      currentWorkspaceId: null,
      workspaces: [],
      activeWorkspace: null,
      planCode: null,
      subscriptionStatus: null,
      entitlements: null,
      usage: null,
      needsPlanSelection: false,
      requestedPlanCode: null,
      isWorkspaceLoading: false,
      workspaceError: null,
      setCurrentWorkspaceId: (id) =>
        set((state) => ({
          currentWorkspaceId: id,
          activeWorkspace:
            state.workspaces.find((workspace) => workspace.id === id) ?? null,
          planCode: null,
          subscriptionStatus: null,
          entitlements: null,
          usage: null,
          needsPlanSelection: false,
          requestedPlanCode: null,
          isWorkspaceLoading: true,
          workspaceError: null,
        })),
      setWorkspaceContext: (context) =>
        set({
          currentWorkspaceId: context.activeWorkspace?.id ?? null,
          workspaces: context.workspaces ?? [],
          activeWorkspace: context.activeWorkspace ?? null,
          planCode: context.planCode ?? null,
          subscriptionStatus: context.subscriptionStatus ?? null,
          entitlements: context.entitlements ?? null,
          usage: context.usage ?? null,
          needsPlanSelection: context.needsPlanSelection ?? false,
          requestedPlanCode: context.requestedPlanCode ?? null,
          isWorkspaceLoading: false,
          workspaceError: null,
        }),
      setWorkspaceLoading: (isWorkspaceLoading) =>
        set({ isWorkspaceLoading, workspaceError: null }),
      setWorkspaceError: (workspaceError) =>
        set({ isWorkspaceLoading: false, workspaceError }),
      clearWorkspaceContext: () =>
        set({
          workspaces: [],
          activeWorkspace: null,
          planCode: null,
          subscriptionStatus: null,
          entitlements: null,
          usage: null,
          needsPlanSelection: false,
          requestedPlanCode: null,
          isWorkspaceLoading: false,
          workspaceError: null,
        }),
    }),
    {
      name: "protek-workspace",
      partialize: ({ currentWorkspaceId }) => ({ currentWorkspaceId }),
    },
  ),
)
