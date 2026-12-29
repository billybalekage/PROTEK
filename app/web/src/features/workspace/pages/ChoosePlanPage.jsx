import { useState } from "react"
import { Link, Navigate } from "react-router"
import { useQuery } from "@tanstack/react-query"
import { AlertCircle, Check } from "lucide-react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/features/auth/hooks/useAuth"
import {
  getPlans,
  selectPlan,
} from "@/features/workspace/api/workspace.api"
import { getApiError } from "@/lib/api-error"

const formatPrice = ({ code, price, currency }) => {
  if (code === "FREE_PERSONAL") return "Gratuit"
  if (price === 0) return "Sur devis"
  return `${price} ${currency} / mois`
}

const quota = (value, label) => {
  if (value === -1) return `${label} illimités`
  if (!Number.isInteger(value)) return `${label} indisponibles`
  return `${label} : ${value}`
}

const describe = ({ max_projects, max_members, export_pdf }) =>
  [
    quota(max_projects, "Projets"),
    quota(max_members, "Membres"),
    export_pdf && "Rapports PDF",
  ].filter(Boolean)

export default function ChoosePlanPage() {
  const {
    user,
    activeWorkspace,
    needsPlanSelection,
    requestedPlanCode,
    refreshWorkspaceContext,
  } = useAuth()
  const [pending, setPending] = useState(null)
  const [error, setError] = useState("")
  const plans = useQuery({
    queryKey: ["plans", activeWorkspace?.id],
    queryFn: getPlans,
    enabled: needsPlanSelection && Boolean(activeWorkspace?.id),
  })

  if (
    user?.accountType === "ENTERPRISE" &&
    activeWorkspace?.type === "PERSONAL"
  ) {
    return <Navigate to="/projects" replace />
  }

  if (!needsPlanSelection && !requestedPlanCode) {
    return <Navigate to="/projects" replace />
  }

  async function choose(code) {
    setPending(code)
    setError("")
    try {
      await selectPlan(code)
      await refreshWorkspaceContext()
    } catch (err) {
      setError(getApiError(err).message)
      setPending(null)
    }
  }

  if (requestedPlanCode && !needsPlanSelection) {
    return (
      <main className="flex min-h-svh items-center justify-center bg-background p-6 text-foreground">
        <Card className="w-full max-w-lg">
          <CardHeader>
            <CardTitle>Demande de plan enregistrée</CardTitle>
            <CardDescription>
              Le plan {requestedPlanCode} ne sera activé qu’après confirmation
              du paiement par le serveur. Le paiement n’est pas encore
              disponible ici.
            </CardDescription>
          </CardHeader>
          <CardFooter>
            <Button
              nativeButton={false}
              render={<Link to="/projects" />}
            >
              Continuer vers les projets
            </Button>
          </CardFooter>
        </Card>
      </main>
    )
  }

  return (
    <main className="flex min-h-svh items-center justify-center bg-background p-6 text-foreground">
      <div className="flex w-full max-w-3xl flex-col gap-6">
        <div className="text-center">
          <h1 className="text-2xl font-bold">Choisissez votre plan</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Les offres payantes ne seront activées qu’après validation du
            paiement par le serveur.
          </p>
        </div>

        {(error || plans.isError) && (
          <Alert variant="destructive">
            <AlertCircle />
            <AlertDescription>
              {error || "Impossible de charger les plans."}
            </AlertDescription>
          </Alert>
        )}
        {plans.isError && (
          <Button onClick={() => plans.refetch()}>Réessayer</Button>
        )}
        {plans.isLoading && <Spinner className="mx-auto size-5" />}
        {!plans.isLoading && !plans.isError && plans.data?.length === 0 && (
          <Alert>
            <AlertDescription>
              Aucun plan n’est configuré pour ce workspace.
            </AlertDescription>
          </Alert>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          {plans.data?.map((plan) => (
            <Card key={plan.code}>
              <CardHeader>
                <CardTitle>{plan.name}</CardTitle>
                <CardDescription>{formatPrice(plan)}</CardDescription>
              </CardHeader>
              <CardContent className="flex-1">
                <ul className="flex flex-col gap-2 text-sm">
                  {describe(plan.features).map((feature) => (
                    <li key={feature} className="flex items-center gap-2">
                      <Check className="size-4 shrink-0" aria-hidden="true" />
                      {feature}
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                <Button
                  className="w-full"
                  disabled={pending !== null}
                  onClick={() => choose(plan.code)}
                >
                  {pending === plan.code && <Spinner />}
                  Choisir {plan.name}
                </Button>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </main>
  )
}
