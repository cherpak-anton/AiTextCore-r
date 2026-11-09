import { siteUrl } from "@/lib/site";

// Google OAuth (authorization code flow), как в старом проекте (lib/google-oauth.ts).
// Ключи — только из .env. Redirect URI должен быть добавлен в Google Cloud Console.
export const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID ?? "";
export const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET ?? "";
export const GOOGLE_REDIRECT_URI = siteUrl("/api/auth/google/callback");

export const GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
export const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
export const GOOGLE_USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";

// Cookie со state: отправляется в Google и сверяется в callback (защита от подмены запроса).
export const STATE_COOKIE = "google_oauth_state";
