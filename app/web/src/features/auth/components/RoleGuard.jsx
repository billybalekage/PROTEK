import { Link, Navigate, Outlet, useLocation } from "react-router"
import { ShieldAlert } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/features/auth/hooks/useAuth"

export function RoleGuard({ roles, children }) {
  const { isAuthenticated, isLoading, activeWorkspace, isWorkspaceLoading } =
    useAuth()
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

  const allowedRoles = (Array.isArray(roles) ? roles : [roles]).filter(Boolean)
  if (allowedRoles.includes(activeWorkspace?.role)) {
    return children ?? <Outlet />
  }

  return (
    <main className="mx-auto flex min-h-svh max-w-lg items-center justify-center p-6">
      <div className="flex w-full flex-col items-start gap-4">
        <Alert>
          <ShieldAlert />
          <AlertTitle>Accès refusé</AlertTitle>
          <AlertDescription>
            Votre rôle dans cet espace de travail ne permet pas d’accéder à
            cette page.
          </AlertDescription>
        </Alert>
        <Button
          nativeButton={false}
          render={<Link to="/projects" replace />}
          variant="outline"
        >
          Retour aux projets
        </Button>
      </div>
    </main>
  )
}
