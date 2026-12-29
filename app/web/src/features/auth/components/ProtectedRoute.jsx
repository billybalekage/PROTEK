import { Navigate, Outlet, useLocation } from "react-router"

import { Card, CardContent } from "@/components/ui/card"
import { needsOrganization } from "@/features/organizations/onboarding"
import { Spinner } from "@/components/ui/spinner"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/hooks/useAuth"

const ONBOARDING_EXEMPT = [
  "/onboarding/organization",
  "/onboarding/plan",
  "/accept-invitation",
]

export function ProtectedRoute({ children }) {
  const {
    user,
    isAuthenticated,
    isLoading,
    workspaces,
    activeWorkspace,
    needsPlanSelection,
    isWorkspaceLoading,
    workspaceError,
    refreshWorkspaceContext,
  } = useAuth()
  const location = useLocation()

  if (isLoading || (isAuthenticated && isWorkspaceLoading)) {
    return (
      <main className="flex min-h-svh items-center justify-center p-6">
        <Card className="w-full max-w-sm">
          <CardContent className="flex items-center justify-center gap-3">
            <Spinner className="size-5" />
            <span className="text-sm text-muted-foreground">
              Vérification de votre session…
            </span>
          </CardContent>
        </Card>
      </main>
    )
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: {
            pathname: location.pathname,
            search: location.search,
            hash: location.hash,
          },
        }}
      />
    )
  }

  if (workspaceError) {
    const retryWorkspaceLoad = async () => {
      try {
        await refreshWorkspaceContext()
      } catch {
        // The provider keeps the error visible until the next successful refresh.
      }
    }

    return (
      <main className="flex min-h-svh items-center justify-center p-6">
        <Card className="w-full max-w-sm">
          <CardContent className="flex flex-col items-center gap-4 text-center">
            <p className="text-sm text-destructive">{workspaceError}</p>
            <Button onClick={retryWorkspaceLoad}>Réessayer</Button>
          </CardContent>
        </Card>
      </main>
    )
  }

  if (
    needsOrganization(user, workspaces) &&
    !ONBOARDING_EXEMPT.includes(location.pathname)
  ) {
    return <Navigate to="/onboarding/organization" replace />
  }

  const skipPersonalPlan =
    user?.accountType === "ENTERPRISE" && activeWorkspace?.type === "PERSONAL"
  if (
    needsPlanSelection &&
    !skipPersonalPlan &&
    !ONBOARDING_EXEMPT.includes(location.pathname)
  ) {
    return <Navigate to="/onboarding/plan" replace />
  }

  return children ?? <Outlet />
}
