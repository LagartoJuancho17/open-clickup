import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { taskReturnPath } from "@/lib/task-return-path";
import {
  GOOGLE_NEXT_COOKIE,
  GOOGLE_STATE_COOKIE,
  appOrigin,
  googleConfig,
  googleRedirectUri,
} from "@/lib/google-oauth";

// Starts "Continue with Google": sends the browser to Google's consent screen.
export async function GET(req: NextRequest) {
  const config = googleConfig();
  if (!config) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", appOrigin(req)));
  }

  const state = randomBytes(24).toString("hex");
  const params = new URLSearchParams({
    client_id: config.clientId,
    redirect_uri: googleRedirectUri(req),
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });

  const res = NextResponse.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params}`);
  const cookie = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  };
  res.cookies.set(GOOGLE_STATE_COOKIE, state, cookie);
  const next = taskReturnPath(req.nextUrl.searchParams.get("next"));
  if (next) res.cookies.set(GOOGLE_NEXT_COOKIE, next, cookie);
  return res;
}
