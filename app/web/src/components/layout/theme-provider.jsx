import { createContext, useContext, useEffect, useState } from "react"

const ThemeProviderContext = createContext({
  theme: "system",
  setTheme: () => null,
})

export function ThemeProvider({
  children,
  defaultTheme = "system",
  storageKey = "protek-theme",
}) {
  const [theme, setThemeState] = useState(() => {
    try {
      return localStorage.getItem(storageKey) || defaultTheme
    } catch {
      return defaultTheme
    }
  })

  useEffect(() => {
    const root = document.documentElement
    const media = window.matchMedia("(prefers-color-scheme: dark)")

    const apply = () => {
      const resolved =
        theme === "system" ? (media.matches ? "dark" : "light") : theme

      root.classList.remove("light", "dark")
      root.classList.add(resolved)
      root.style.colorScheme = resolved

      const meta = document.querySelector('meta[name="theme-color"]')
      if (meta) {
        meta.setAttribute("content", resolved === "dark" ? "#0E0E10" : "#F2F2F5")
      }
    }

    apply()

    if (theme !== "system") return
    media.addEventListener("change", apply)
    return () => media.removeEventListener("change", apply)
  }, [theme])

  const setTheme = (next) => {
    try {
      localStorage.setItem(storageKey, next)
    } catch {
      // stockage indisponible (navigation privée) : le thème reste pour la session
    }
    setThemeState(next)
  }

  return (
    <ThemeProviderContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeProviderContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeProviderContext)
  if (context === undefined) {
    throw new Error("useTheme doit être utilisé dans un ThemeProvider")
  }
  return context
}