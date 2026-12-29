import "@fontsource/wix-madefor-display/500.css";
import "@fontsource/wix-madefor-text/400.css";
import "@fontsource/wix-madefor-text/500.css";
import React from "react";
import ReactDOM from "react-dom/client";
import { RouterProvider } from "react-router/dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider } from "@/hooks/auth";
import { ThemeProvider } from "@/hooks/theme";
import { PrivacyProvider } from "@/hooks/privacy";
import { isSupabaseConfigured } from "@/lib/supabase";
import { router } from "@/App";
import { EmptyState } from "@/components/ui";
import "./index.css";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
  },
});

function ConfigError() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[560px] items-center p-md">
      <EmptyState
        title="Raas Paisa isn't connected to Supabase yet"
        body="Copy .env.example to .env.local, set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY, then restart the dev server."
      />
    </main>
  );
}

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    {isSupabaseConfigured ? (
      <ThemeProvider>
        <PrivacyProvider>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <RouterProvider router={router} />
            </AuthProvider>
          </QueryClientProvider>
        </PrivacyProvider>
      </ThemeProvider>
    ) : (
      <ConfigError />
    )}
  </React.StrictMode>,
);
