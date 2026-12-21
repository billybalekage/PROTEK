"use client"

import { useEffect, useState } from "react"

import { Alert, AlertDescription } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import {
  listSessions,
  revokeOtherSessions,
  revokeSession,
} from "@/features/auth/api/auth.api"
import { getApiError } from "@/lib/api-error"

export default function SessionsPage() {
  const [sessions, setSessions] = useState([])
  const [error, setError] = useState("")
  const [isLoading, setIsLoading] = useState(true)
  const [busyId, setBusyId] = useState("")

  async function load() {
    setError("")
    setIsLoading(true)
    try {
      const result = await listSessions()
      setSessions(result?.sessions ?? [])
    } catch (err) {
      setError(getApiError(err).message)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function revoke(id) {
    setBusyId(id)
    setError("")
    try {
      await revokeSession(id)
      await load()
    } catch (err) {
      setError(getApiError(err).message)
      setBusyId("")
    }
  }

  async function revokeOthers() {
    setBusyId("others")
    setError("")
    try {
      await revokeOtherSessions()
      await load()
    } catch (err) {
      setError(getApiError(err).message)
      setBusyId("")
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Sessions actives</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Gérez les appareils connectés à votre compte.
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {isLoading ? (
        <div className="flex justify-center py-12">
          <Spinner />
        </div>
      ) : (
        <>
          <div className="flex justify-end">
            <Button
              variant="outline"
              disabled={Boolean(busyId)}
              onClick={revokeOthers}
            >
              {busyId === "others" ? <Spinner /> : "Révoquer les autres sessions"}
            </Button>
          </div>

          <div className="flex flex-col gap-3">
            {sessions.map((session) => (
              <div
                key={session.id}
                className="flex items-center justify-between rounded-lg border p-4"
              >
                <div>
                  <p className="font-medium">
                    {session.userAgent || "Appareil inconnu"}
                    {session.current ? " · Session actuelle" : ""}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {session.approxLocation || "Localisation inconnue"} ·{" "}
                    {new Date(session.lastActivityAt).toLocaleString("fr-FR")}
                  </p>
                </div>
                {!session.current && (
                  <Button
                    variant="outline"
                    disabled={Boolean(busyId)}
                    onClick={() => revoke(session.id)}
                  >
                    {busyId === session.id ? <Spinner /> : "Révoquer"}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  )
}