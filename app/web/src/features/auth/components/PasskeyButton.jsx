import { useState } from "react"
import { KeyRound } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

export function PasskeyButton({
  onClick,
  disabled = false,
  className,
  ...props
}) {
  const [isLoading, setIsLoading] = useState(false)

  async function handleClick(event) {
    if (!onClick || disabled || isLoading) return

    setIsLoading(true)
    try {
      await onClick(event)
    } finally {
      setIsLoading(false)
    }

  }

  return (
    <Button
      type="button"
      variant="outline"
      size="lg"
      className={className}
      disabled={disabled || isLoading || !onClick}
      aria-busy={isLoading}
      onClick={handleClick}
      {...props}
    >
      {isLoading ? <Spinner /> : <KeyRound />}
      {isLoading ? "Connexion…" : "Clé d’accès"}
    </Button>
  )
}