import { QueryClient, QueryClientProvider } from "@tanstack/react-query"
import { Toaster } from "react-hot-toast"

import { AuthProvider } from "@/features/auth/context/AuthProvider"

export const queryClient = new QueryClient()

export function AppProvider({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {children}
        <Toaster
          position="bottom-right"
          gutter={8}
          toastOptions={{
            duration: 4000,
            style: {
              background: "var(--popover)",
              color: "var(--popover-foreground)",
              border: "1px solid var(--border)",
              borderRadius: "0.75rem",
              boxShadow: "0 8px 24px rgb(0 0 0 / 0.12)",
              fontSize: "0.875rem",
              padding: "0.75rem 1rem",
            },
            success: {
              iconTheme: {
                primary: "var(--success)",
                secondary: "var(--success-foreground)",
              },
            },
            error: {
              duration: 6000,
              iconTheme: {
                primary: "var(--destructive)",
                secondary: "var(--destructive-foreground)",
              },
            },
          }}
        />
      </AuthProvider>
    </QueryClientProvider>
  )
}