"use client";

import { useEffect, useState } from "react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import {
  listSessions,
  revokeOtherSessions,
  revokeSession,
} from "@/features/auth/api/auth.api";
import { getApiError, LocalAuthError } from "@/lib/api-error";
import { notifyError, notifySuccess } from "@/lib/notifications";
import { useAuth } from "@/features/auth/hooks/useAuth";
import { getMe } from "@/features/auth/api/auth.api";

export default function SessionsPage() {
  const { user, sessionId } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [pending, setPending] = useState(null);

  async function load() {
    setError("");
    setIsLoading(true);
    try {
      const result = await listSessions();
      setSessions(result?.sessions ?? []);
    } catch (err) {
      notifyError(err);
      setError(getApiError(err).message);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function assertCurrentIdentity() {
    const result = await getMe();
    if (result?.user?.id !== user?.id || result?.sessionId !== sessionId) {
      throw new LocalAuthError(
        "La session a changé. Reconnectez-vous avant de continuer.",
      );
    }
  }

  async function revoke(id) {
    setBusyId(id);
    setError("");
    try {
      await assertCurrentIdentity();
      await revokeSession(id);
      notifySuccess("Session révoquée.");
      await load();
    } catch (err) {
      notifyError(err);
      setError(getApiError(err).message);
    } finally {
      setBusyId("");
    }
  }

  async function revokeOthers() {
    setBusyId("others");
    setError("");
    try {
      await assertCurrentIdentity();
      await revokeOtherSessions();
      notifySuccess("Les autres sessions ont été révoquées.");
      await load();
    } catch (err) {
      notifyError(err);
      setError(getApiError(err).message);
    } finally {
      setBusyId("");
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
              onClick={() => setPending({ others: true })}
            >
              {busyId === "others" ? (
                <Spinner />
              ) : (
                "Révoquer les autres sessions"
              )}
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
                    onClick={() => setPending({ id: session.id })}
                  >
                    {busyId === session.id ? <Spinner /> : "Révoquer"}
                  </Button>
                )}
              </div>
            ))}
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(pending)}
        onOpenChange={(open) => !open && setPending(null)}
        title={
          pending?.others
            ? "Révoquer les autres sessions ?"
            : "Révoquer cette session ?"
        }
        description="Les appareils concernés seront déconnectés."
        confirmLabel="Révoquer"
        onConfirm={() => (pending.others ? revokeOthers() : revoke(pending.id))}
      />
    </main>
  );
}
