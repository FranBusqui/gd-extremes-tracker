import type { IdentityProvider } from "../application/ports.ts";

const API = "https://discord.com/api";

interface DiscordUser {
  id: string;
  username: string;
  global_name: string | null;
  avatar: string | null;
}

export function createDiscord(clientId: string, clientSecret: string, redirectUri: string): IdentityProvider {
  async function request<T>(path: string, init: RequestInit): Promise<T> {
    const res = await fetch(API + path, { ...init, signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`Discord respondió ${res.status} en ${path}`);
    return await res.json() as T;
  }

  return {
    loginUrl: state => `${API}/oauth2/authorize?${new URLSearchParams({
      client_id: clientId, redirect_uri: redirectUri, response_type: "code", scope: "identify", state,
    })}`,

    async identify(code) {
      const { access_token } = await request<{ access_token: string }>("/oauth2/token", {
        method: "POST",
        body: new URLSearchParams({
          client_id: clientId, client_secret: clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code", code,
        }),
      });
      // El token se usa solo aquí y no se guarda.
      const user = await request<DiscordUser>("/users/@me", { headers: { authorization: `Bearer ${access_token}` } });
      return {
        discordId: user.id,
        name: user.global_name ?? user.username,
        avatarUrl: user.avatar && `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.png?size=128`,
      };
    },
  };
}
