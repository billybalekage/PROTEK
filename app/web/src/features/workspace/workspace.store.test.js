import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("zustand/middleware", () => ({
  persist: (initializer) => initializer,
}))

import { useWorkspaceStore } from "@/features/workspace/workspace.store"

const personalWorkspace = {
  id: "personal-1",
  name: "Personnel",
  type: "PERSONAL",
  role: "OWNER",
}
const organizationWorkspace = {
  id: "organization-1",
  name: "Entreprise",
  type: "ORGANIZATION",
  role: "OWNER",
}

beforeEach(() => {
  useWorkspaceStore.setState({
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
  })
})

describe("workspace store", () => {
  it("keeps the active workspace and server entitlements together", () => {
    useWorkspaceStore.getState().setWorkspaceContext({
      workspaces: [personalWorkspace, organizationWorkspace],
      activeWorkspace: personalWorkspace,
      planCode: "FREE_PERSONAL",
      subscriptionStatus: "ACTIVE",
      entitlements: { max_projects: 3 },
      usage: { projects: { used: 1, limit: 3 } },
      needsPlanSelection: true,
    })

    expect(useWorkspaceStore.getState()).toMatchObject({
      currentWorkspaceId: "personal-1",
      activeWorkspace: personalWorkspace,
      planCode: "FREE_PERSONAL",
      entitlements: { max_projects: 3 },
      usage: { projects: { used: 1, limit: 3 } },
      needsPlanSelection: true,
    })
  })

  it("clears previous plan and usage while a new workspace loads", () => {
    useWorkspaceStore.getState().setWorkspaceContext({
      workspaces: [personalWorkspace, organizationWorkspace],
      activeWorkspace: personalWorkspace,
      planCode: "FREE_PERSONAL",
      subscriptionStatus: "ACTIVE",
      entitlements: { max_projects: 3 },
      usage: { projects: { used: 1, limit: 3 } },
    })

    useWorkspaceStore
      .getState()
      .setCurrentWorkspaceId(organizationWorkspace.id)

    expect(useWorkspaceStore.getState()).toMatchObject({
      currentWorkspaceId: "organization-1",
      activeWorkspace: organizationWorkspace,
      entitlements: null,
      usage: null,
      needsPlanSelection: false,
      requestedPlanCode: null,
      isWorkspaceLoading: true,
    })
  })
})
