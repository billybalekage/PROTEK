export function getSafeRedirect(from) {
  const candidate =
    typeof from === "string"
      ? from
      : `${from?.pathname || "/projects"}${from?.search || ""}${from?.hash || ""}`

  if (
    !candidate.startsWith("/") ||
    candidate.startsWith("//") ||
    candidate.includes("\\")
  ) {
    return "/projects"
  }

  try {
    const url = new URL(candidate, "http://protek.local")
    if (url.origin !== "http://protek.local") return "/projects"
    return `${url.pathname}${url.search}${url.hash}`
  } catch {
    return "/projects"
  }
}
