import { Navigate, Outlet, useLocation } from "react-router"

import { Card, CardContent } from "@/components/ui/card"
import { needsOrganization } from "@/features/organizations/onboarding"
import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/features/auth/hooks/useAuth"

const ONBOARDING_EXEMPT = ["/onboarding/organization", "/accept-invitation"]

export function ProtectedRoute({ children }) {
  const { user, isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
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

  if (
    needsOrganization(user) &&
    !ONBOARDING_EXEMPT.includes(location.pathname)
  ) {
    return <Navigate to="/onboarding/organization" replace />
  }

  return children ?? <Outlet />
}
