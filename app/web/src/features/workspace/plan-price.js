export const formatPlanPrice = ({ code, price, currency, billingInterval }) => {
  if (code === "FREE_PERSONAL") return "Gratuit"
  if (price === 0) return "Sur devis"

  const intervalLabels = {
    MONTHLY: "par mois",
    YEARLY: "par an",
    ONE_TIME: "paiement unique",
  }
  const intervalLabel = intervalLabels[billingInterval]
  if (!intervalLabel) return `${price} ${currency}`

  return `${price} ${currency} · ${intervalLabel}`
}
