import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { App } from "@capacitor/app";
import { Browser } from "@capacitor/browser";

import { getCurrentUser, completeGoogleOAuthMobile, type AppwriteUser } from "@/lib/appwrite-auth";

type AuthState = {
  user: AppwriteUser | null;
  loading: boolean;
};

const AuthContext = createContext<AuthState>({
  user: null,
  loading: true,
});

const CALLBACK_PREFIX = "appwrite-callback-6ab3b4f60024bedabd55://";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
  });

  const router = useRouter();
  const queryClient = useQueryClient();

  useEffect(() => {
    let active = true;
    let handlingOAuth = false;

    let appListener: { remove: () => Promise<void> } | undefined;

    const refresh = async () => {
      try {
        const user = await getCurrentUser();

        if (active) {
          setState({ user, loading: false });
        }
      } catch {
        if (active) {
          setState({ user: null, loading: false });
        }
      }
    };

    const changed = () => {
      void refresh();
      router.invalidate();
      void queryClient.invalidateQueries();
    };

    const handleAppUrl = async (url: string) => {
	console.log("[Locapp OAuth] URL recebida:", url);
      if (!url.startsWith(CALLBACK_PREFIX) || handlingOAuth) {
        return;
      }

      handlingOAuth = true;

      try {
        try {
          await Browser.close();
        } catch {
          // O navegador pode já estar fechado.
        }

        await completeGoogleOAuthMobile(url);
      } catch (error) {
        console.error("Erro no retorno OAuth:", error);

        window.dispatchEvent(
          new CustomEvent("locapp:auth-error", {
            detail: {
              message:
                error instanceof Error
                  ? error.message
                  : "Não foi possível concluir o login Google.",
            },
          }),
        );
      } finally {
        handlingOAuth = false;
      }
    };

    void refresh();

    window.addEventListener("locapp:auth-changed", changed);
    window.addEventListener("focus", changed);

    // Receber o retorno OAuth enquanto a aplicação está aberta.
    void App.addListener("appUrlOpen", ({ url }) => {
	console.log("[Locapp OAuth] Evento appUrlOpen recebido:", url);
      if (active) {
        void handleAppUrl(url);
      }
    })
      .then((listener) => {
        if (active) {
          appListener = listener;
        } else {
          void listener.remove();
        }
      })
      .catch((error) => {
        console.error("Erro ao registar listener OAuth:", error);
      });

    // Verificar se a aplicação foi aberta diretamente pelo callback.
    void App.getLaunchUrl()
      .then((launch) => {
        if (active && launch?.url) {
          void handleAppUrl(launch.url);
        }
      })
      .catch((error) => {
        console.error("Erro ao verificar URL inicial:", error);
      });

    return () => {
      active = false;

      window.removeEventListener("locapp:auth-changed", changed);
      window.removeEventListener("focus", changed);

      if (appListener) {
        void appListener.remove();
      }
    };
  }, [router, queryClient]);

  return <AuthContext.Provider value={state}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
