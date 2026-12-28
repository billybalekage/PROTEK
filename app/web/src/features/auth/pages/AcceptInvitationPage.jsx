import { useEffect, useState } from "react"
import { useSearchParams } from "react-router"

import { acceptInvitation } from "@/features/auth/api/auth.api"
import { notifySuccess } from "@/lib/notifications"

export default function AcceptInvitationPage() {
  const [params] = useSearchParams()
  const [state, setState] = useState("pending")
  const [message, setMessage] = useState("")

  useEffect(() => {
    const organizationId = params.get("organizationId")
    const invitationId = params.get("invitationId")
    const token = params.get("token")
    if (!organizationId || !invitationId || !token) {
      setState("error")
      setMessage("Lien d’invitation incomplet.")
      return
    }

    acceptInvitation({ organizationId, invitationId, token })
      .then(() => {
        setState("success")
        notifySuccess("Invitation acceptée.")
      })
      .catch((error) => {
        setState("error")
        setMessage(
          error?.response?.data?.error?.message ||
            "Impossible d’accepter cette invitation.",
        )
      })
  }, [params])

  return (
    <main className="flex min-h-svh items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold">Accepter l’invitation</h1>
        <p className="mt-4">
          {state === "pending"
            ? "Validation de l’invitation…"
            : state === "success"
              ? "Invitation acceptée."
              : message}
        </p>
      </div>
    </main>
  )
}