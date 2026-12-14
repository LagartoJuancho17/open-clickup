import { timingSafeEqual } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { ApiError } from "@/lib/api-helpers";
import { createAccount } from "@/lib/accounts";
import { taskReturnPath } from "@/lib/task-return-path";
import {
  GOOGLE_NEXT_COOKIE,
  GOOGLE_STATE_COOKIE,
  appOrigin,
  googleConfig,
  googleRedirectUri,
} from "@/lib/google-oauth";

type GoogleProfile = {
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
};

function sameState(a: string | undefined, b: string | null): boolean {
  if (!a || !b) return false;
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// Google sends the browser back here after the user picks an account.
export async function GET(req: NextRequest) {
  const origin = appOrigin(req);
  const fail = (code: string) => {
    const res = NextResponse.redirect(new URL(`/login?error=${code}`, origin));
    res.cookies.delete(GOOGLE_STATE_COOKIE);
    res.cookies.delete(GOOGLE_NEXT_COOKIE);
    return res;
  };

  const config = googleConfig();
  if (!config) return fail("google_not_configured");

  const params = req.nextUrl.searchParams;
  if (params.get("error")) return fail("google_cancelled");
  if (!sameState(req.cookies.get(GOOGLE_STATE_COOKIE)?.value, params.get("state"))) {
    return fail("google_failed");
  }
  const code = params.get("code");
  if (!code) return fail("google_failed");

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: config.clientId,
        client_secret: config.clientSecret,
        redirect_uri: googleRedirectUri(req),
        grant_type: "authorization_code",
      }),
    });
    if (!tokenRes.ok) return fail("google_failed");
    const { access_token } = (await tokenRes.json()) as { access_token?: string };
    if (!access_token) return fail("google_failed");

    const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
      headers: { Authorization: `Bearer ${access_token}` },
    });
    if (!profileRes.ok) return fail("google_failed");
    const profile = (await profileRes.json()) as GoogleProfile;
    const email = profile.email?.trim().toLowerCase();
    if (!email || profile.email_verified !== true) return fail("google_unverified");

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      user = await createAccount({
        name: profile.name?.trim() || email.split("@")[0],
        email,
        avatarUrl: profile.picture ?? null,
      });
    }

    await createSession(user.id);
    const next = taskReturnPath(req.cookies.get(GOOGLE_NEXT_COOKIE)?.value ?? null);
    const res = NextResponse.redirect(new URL(next ?? "/", origin));
    res.cookies.delete(GOOGLE_STATE_COOKIE);
    res.cookies.delete(GOOGLE_NEXT_COOKIE);
    return res;
  } catch (e) {
    if (e instanceof ApiError && e.status === 403) return fail("signup_closed");
    console.error("Google sign-in failed", e);
    return fail("google_failed");
  }
}
