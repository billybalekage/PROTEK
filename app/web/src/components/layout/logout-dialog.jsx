import { useNavigate } from "react-router"

import { ConfirmDialog } from "@/components/common/Confirm-dialog"
import { useAuth } from "@/features/auth/hooks/useAuth"
import { notifyError, notifySuccess } from "@/lib/notifications"

export function LogoutDialog({ open, onOpenChange }) {
  const navigate = useNavigate()
  const { logout } = useAuth()

  async function handleLogout() {
    try {
      await logout()
      notifySuccess("Vous êtes déconnecté.")
    } catch (error) {
      if (!error?.response) notifyError(error)
    } finally {
      navigate("/login", { replace: true })
    }
  }

  return (
    <ConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Se déconnecter ?"
      description="Vous devrez vous reconnecter pour accéder à vos projets."
      confirmLabel="Se déconnecter"
      onConfirm={handleLogout}
    />
  )
}