import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { getCurrentUser, type AppwriteUser } from "@/lib/appwrite-auth";

type AuthState = { user: AppwriteUser | null; loading: boolean };
const AuthContext = createContext<AuthState>({ user: null, loading: true });

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({ user: null, loading: true });
  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const user = await getCurrentUser();
        if (active) setState({ user, loading: false });
      } catch {
        if (active) setState({ user: null, loading: false });
      }
    };
    const changed = () => {
      void refresh();
      router.invalidate();
      void queryClient.invalidateQueries();
    };
    void refresh();
    window.addEventListener("locapp:auth-changed", changed);
    window.addEventListener("focus", changed);
    return () => {
      active = false;
      window.removeEventListener("locapp:auth-changed", changed);
      window.removeEventListener("focus", changed);
    };
  }, [router, queryClient]);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() { return useContext(AuthContext); }
