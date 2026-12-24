import { Account, Client, OAuthProvider } from "appwrite";
import { Browser } from "@capacitor/browser";
import { Capacitor } from "@capacitor/core";

const endpoint =
  (import.meta.env.VITE_APPWRITE_ENDPOINT as string | undefined)?.replace(/\/+$/, "") ||
  "https://fra.cloud.appwrite.io/v1";

const projectId =
  (import.meta.env.VITE_APPWRITE_PROJECT_ID as string | undefined) || "6ab3b4f60024bedabd55";

const callbackUrl = "appwrite-callback-6ab3b4f60024bedabd55://localhost";

const client = new Client().setEndpoint(endpoint).setProject(projectId);

const account = new Account(client);

export type AppwriteUser = {
  $id: string;
  id: string;
  email: string;
  name?: string;
  phone?: string;
  status?: boolean;
  emailVerification?: boolean;
  prefs?: Record<string, unknown>;
};

function headers(json = true): HeadersInit {
  if (!projectId) {
    throw new Error("VITE_APPWRITE_PROJECT_ID não está configurado.");
  }

  return {
    "X-Appwrite-Project": projectId,
    ...(json ? { "Content-Type": "application/json" } : {}),
  };
}

async function request<T>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`${endpoint}${path}`, {
    method,
    headers: headers(),
    credentials: "include",
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      typeof data.message === "string" ? data.message : "Não foi possível concluir a operação.";

    const error = new Error(message) as Error & {
      code?: number;
      type?: string;
    };

    error.code = data.code;
    error.type = data.type;
    throw error;
  }

  return data as T;
}

export async function getCurrentUser(): Promise<AppwriteUser | null> {
  try {
    const user = await request<Omit<AppwriteUser, "id">>("/account");
    const prefs = user.prefs ?? {};
    const phone = user.phone?.trim() || (typeof prefs.phone === "string" ? prefs.phone : "") || (typeof prefs.telefone === "string" ? prefs.telefone : "");
    const name = user.name?.trim() || (typeof prefs.name === "string" ? prefs.name : "") || (typeof prefs.full_name === "string" ? prefs.full_name : "");
    return { ...user, name, phone, id: user.$id };
  } catch (error) {
    if ((error as { code?: number }).code === 401) return null;
    throw error;
  }
}

export async function createAccessToken(): Promise<string> {
  const result = await request<{ jwt: string }>("/account/jwt", "POST", {});
  return result.jwt;
}

export async function signIn(email: string, password: string) {
  await request("/account/sessions/email", "POST", { email, password });
  window.dispatchEvent(new Event("locapp:auth-changed"));
}

export async function signUp(email: string, password: string, accountType: "personal" | "business" = "personal", name = "") {
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedName = name.trim();

  await request("/account", "POST", {
    userId: crypto.randomUUID(),
    email: normalizedEmail,
    password,
    ...(normalizedName ? { name: normalizedName } : {}),
  });

  await signIn(normalizedEmail, password);
  await request("/account/prefs", "PATCH", { prefs: { locapp_account_type: accountType } });
  await sendEmailVerification(`${window.location.origin}/verificar-email`);
  window.dispatchEvent(new Event("locapp:auth-changed"));
}

export async function updateAccountProfile(name: string, phone: string) {
  const normalizedName = name.trim();
  const normalizedPhone = phone.trim();
  if (!normalizedName) throw new Error("Informe o seu nome.");

  await request("/account/name", "PATCH", { name: normalizedName });

  const current = await request<AppwriteUser>("/account");
  await request("/account/prefs", "PATCH", {
    prefs: {
      ...(current.prefs ?? {}),
      phone: normalizedPhone,
    },
  });

  window.dispatchEvent(new Event("locapp:auth-changed"));
}

export async function updateAccountType(accountType: "personal" | "business") {
  await request("/account/prefs", "PATCH", { prefs: { locapp_account_type: accountType } });
  window.dispatchEvent(new Event("locapp:auth-changed"));
}

export async function signOut() {
  await request("/account/sessions/current", "DELETE");
  window.dispatchEvent(new Event("locapp:auth-changed"));
}

export async function sendEmailVerification(url: string) {
  return request("/account/verification", "POST", { url });
}

export async function completeEmailVerification(userId: string, secret: string) {
  await request("/account/verification", "PUT", { userId, secret });
  window.dispatchEvent(new Event("locapp:auth-changed"));
}

export async function sendPasswordRecovery(email: string, url: string) {
  return request("/account/recovery", "POST", { email, url });
}

export async function completePasswordRecovery(userId: string, secret: string, password: string) {
  return request("/account/recovery", "PUT", {
    userId,
    secret,
    password,
    passwordAgain: password,
  });
}

export function signInWithGoogle(redirectUrl: string) {
  const url = new URL(`${endpoint}/account/sessions/oauth2/google`);

  url.searchParams.set("project", projectId);
  url.searchParams.set("success", redirectUrl);
  url.searchParams.set("failure", redirectUrl);

  window.location.assign(url.toString());
}

export async function startGoogleOAuthMobile() {
  if (!Capacitor.isNativePlatform()) {
    throw new Error("Esta operação só está disponível na aplicação móvel.");
  }

  const loginUrl = new URL(`${endpoint}/account/tokens/oauth2/${OAuthProvider.Google}`);

  loginUrl.searchParams.set("project", projectId);
  loginUrl.searchParams.set("success", callbackUrl);
  loginUrl.searchParams.set("failure", callbackUrl);

  await Browser.open({
    url: loginUrl.toString(),
  });
}

export async function completeGoogleOAuthMobile(callback: string) {
  const url = new URL(callback);

  if (url.protocol !== "appwrite-callback-6ab3b4f60024bedabd55:") {
    throw new Error("Endereço de retorno OAuth inválido.");
  }

  const error = url.searchParams.get("error");
  if (error) {
    throw new Error(
      url.searchParams.get("error_description") || "A autenticação com Google não foi concluída.",
    );
  }

  const userId = url.searchParams.get("userId");
  const secret = url.searchParams.get("secret");

  if (!userId || !secret) {
    throw new Error("O retorno do Google não contém os dados necessários.");
  }

  await account.createSession({ userId, secret });

  window.dispatchEvent(new Event("locapp:auth-changed"));
}
