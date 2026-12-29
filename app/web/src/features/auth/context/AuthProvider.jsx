"use client"

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { useQueryClient } from "@tanstack/react-query"

import { getMe, logout as logoutRequest } from "@/features/auth/api/auth.api"
import { AuthContext } from "@/features/auth/context/auth.context"
import { getCurrentWorkspaceContext } from "@/features/workspace/api/workspace.api"
import { isWorkspaceId } from "@/features/workspace/workspace-id"
import { useWorkspaceStore } from "@/features/workspace/workspace.store"
import { clearAccessToken } from "@/lib/store"

const LOCAL_LOGOUT_FLAG = "protek_local_logout"
const NETWORK_TIMEOUT_MS = 5000

const getMeWithTimeout = () =>
  Promise.race([
    getMe(),
    new Promise((_, reject) =>
      setTimeout(
        () => reject(new Error("Délai de connexion dépassé")),
        NETWORK_TIMEOUT_MS,
      ),
    ),
  ])

const errorStatus = (error) => error?.response?.status
const errorMessage = (error) =>
  error?.response?.data?.error?.message ||
  error?.message ||
  "Impossible de charger le workspace."

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [sessionId, setSessionId] = useState(null)
  const [isLoading, setIsLoading] = useState(
    () =>
      typeof window !== "undefined" &&
      sessionStorage.getItem(LOCAL_LOGOUT_FLAG) !== "1",
  )
  const requestGeneration = useRef(0)
  const workspaceRequestGeneration = useRef(0)
  const queryClient = useQueryClient()
  const workspaces = useWorkspaceStore((state) => state.workspaces)
  const activeWorkspace = useWorkspaceStore((state) => state.activeWorkspace)
  const planCode = useWorkspaceStore((state) => state.planCode)
  const subscriptionStatus = useWorkspaceStore(
    (state) => state.subscriptionStatus,
  )
  const entitlements = useWorkspaceStore((state) => state.entitlements)
  const usage = useWorkspaceStore((state) => state.usage)
  const needsPlanSelection = useWorkspaceStore(
    (state) => state.needsPlanSelection,
  )
  const requestedPlanCode = useWorkspaceStore(
    (state) => state.requestedPlanCode,
  )
  const isWorkspaceLoading = useWorkspaceStore(
    (state) => state.isWorkspaceLoading,
  )
  const workspaceError = useWorkspaceStore((state) => state.workspaceError)

  const refreshWorkspaceContext = useCallback(
    async (preferredWorkspaceId = useWorkspaceStore.getState().currentWorkspaceId) => {
      const currentRequest = ++workspaceRequestGeneration.current
      const store = useWorkspaceStore.getState()
      store.setWorkspaceLoading(true)

      const applyContext = (context) => {
        if (currentRequest !== workspaceRequestGeneration.current) return null
        store.setWorkspaceContext(context)
        const hasOrganization = context.workspaces.some(
          (workspace) => workspace.type === "ORGANIZATION",
        )
        setUser((currentUser) =>
          currentUser ? { ...currentUser, hasOrganization } : currentUser,
        )
        return context
      }

      if (isWorkspaceId(preferredWorkspaceId)) {
        store.setCurrentWorkspaceId(preferredWorkspaceId)
        try {
          const context = await getCurrentWorkspaceContext()
          if (context?.activeWorkspace?.id === preferredWorkspaceId) {
            return applyContext(context)
          }
        } catch (error) {
          if (![403, 404].includes(errorStatus(error))) {
            if (currentRequest === workspaceRequestGeneration.current) {
              store.setWorkspaceError(errorMessage(error))
            }
            throw error
          }
        }
      } else if (preferredWorkspaceId) {
        store.setCurrentWorkspaceId(null)
      }

      if (currentRequest !== workspaceRequestGeneration.current) return null
      store.setCurrentWorkspaceId(null)
      try {
        const context = await getCurrentWorkspaceContext({
          skipWorkspaceHeader: true,
        })
        if (!context?.activeWorkspace?.id) {
          throw new Error("Aucun workspace actif n'a été renvoyé par le serveur.")
        }
        return applyContext(context)
      } catch (error) {
        if (currentRequest === workspaceRequestGeneration.current) {
          store.setWorkspaceError(errorMessage(error))
        }
        throw error
      }
    },
    [],
  )

  const refreshUser = useCallback(async () => {
    const generation = requestGeneration.current
    let result
    try {
      result = await getMe()
    } catch {
      if (generation === requestGeneration.current) {
        setUser(null)
        setSessionId(null)
        useWorkspaceStore.getState().clearWorkspaceContext()
      }
      return null
    }

    if (generation !== requestGeneration.current) return null
    setUser(result?.user ?? null)
    setSessionId(result?.sessionId ?? null)
    if (result?.user) {
      try {
        await refreshWorkspaceContext()
      } catch {
        // The workspace error is retained in the shared store for the route guard.
      }
    }
    return result?.user ?? null
  }, [refreshWorkspaceContext])

  const setAuthenticatedUser = useCallback((result) => {
    requestGeneration.current += 1
    workspaceRequestGeneration.current += 1
    setUser(result?.user ?? null)
    setSessionId(result?.sessionId ?? null)
    const workspaceStore = useWorkspaceStore.getState()
    workspaceStore.clearWorkspaceContext()
    workspaceStore.setWorkspaceLoading(true)
    sessionStorage.removeItem(LOCAL_LOGOUT_FLAG)
  }, [])

  const switchWorkspace = useCallback(
    async (workspaceId) => {
      const store = useWorkspaceStore.getState()
      if (!store.workspaces.some((workspace) => workspace.id === workspaceId)) {
        throw new Error("Ce workspace n'est pas accessible à cet utilisateur.")
      }
      await queryClient.cancelQueries()
      queryClient.clear()
      store.setCurrentWorkspaceId(workspaceId)
      return refreshWorkspaceContext(workspaceId)
    },
    [queryClient, refreshWorkspaceContext],
  )

  useEffect(() => {
    let active = true
    const generation = requestGeneration.current

    if (sessionStorage.getItem(LOCAL_LOGOUT_FLAG) === "1") {
      useWorkspaceStore.getState().setWorkspaceLoading(false)
      return () => {
        active = false
      }
    }

    getMeWithTimeout()
      .then(async (result) => {
        if (!active || generation !== requestGeneration.current) return
        setUser(result?.user ?? null)
        setSessionId(result?.sessionId ?? null)
        if (result?.user) {
          try {
            await refreshWorkspaceContext()
          } catch {
            // ProtectedRoute displays the workspace error and offers a retry.
          }
        }
      })
      .catch(() => {
        if (active && generation === requestGeneration.current) {
          setUser(null)
          setSessionId(null)
          useWorkspaceStore.getState().clearWorkspaceContext()
        }
      })
      .finally(() => {
        if (active && generation === requestGeneration.current) {
          setIsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [refreshWorkspaceContext])

  const logout = useCallback(async () => {
    requestGeneration.current += 1
    workspaceRequestGeneration.current += 1
    try {
      await logoutRequest()
      sessionStorage.removeItem(LOCAL_LOGOUT_FLAG)
    } finally {
      queryClient.clear()
      clearAccessToken()
      useWorkspaceStore.getState().clearWorkspaceContext()
      setUser(null)
      setSessionId(null)
    }
  }, [queryClient])

  const value = useMemo(
    () => ({
      user,
      sessionId,
      isLoading,
      refreshUser,
      setAuthenticatedUser,
      logout,
      isAuthenticated: Boolean(user),
      workspaces,
      activeWorkspace,
      planCode,
      subscriptionStatus,
      entitlements,
      usage,
      needsPlanSelection,
      requestedPlanCode,
      isWorkspaceLoading,
      workspaceError,
      refreshWorkspaceContext,
      switchWorkspace,
    }),
    [
      user,
      sessionId,
      isLoading,
      refreshUser,
      setAuthenticatedUser,
      logout,
      workspaces,
      activeWorkspace,
      planCode,
      subscriptionStatus,
      entitlements,
      usage,
      needsPlanSelection,
      requestedPlanCode,
      isWorkspaceLoading,
      workspaceError,
      refreshWorkspaceContext,
      switchWorkspace,
    ],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
