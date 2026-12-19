import { createContext, useContext } from "react"

export const ThemeProviderContext = createContext({
  theme: "system",
  setTheme: () => null,
})

export function useTheme() {
  const context = useContext(ThemeProviderContext)
  if (context === undefined) {
    throw new Error("useTheme doit être utilisé dans un ThemeProvider")
  }
  return context
}