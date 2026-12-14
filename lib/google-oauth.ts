import type { NextRequest } from "next/server";

export const GOOGLE_STATE_COOKIE = "cu_google_state";
export const GOOGLE_NEXT_COOKIE = "cu_google_next";

export function googleConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) return null;
  return { clientId, clientSecret };
}

/** Public origin of the app (APP_URL if set, else the request's own origin). */
export function appOrigin(req: NextRequest): string {
  const fromEnv = process.env.APP_URL?.trim().replace(/\/+$/, "");
  return fromEnv || req.nextUrl.origin;
}

export function googleRedirectUri(req: NextRequest): string {
  return `${appOrigin(req)}/api/auth/google/callback`;
}
