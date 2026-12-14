"use client";

import { useEffect, useState } from "react";
import { taskReturnPath } from "@/lib/task-return-path";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // errors sent back by the Google sign-in callback (/login?error=...)
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("error");
    if (code) setError(GOOGLE_ERRORS[code] ?? "Google sign-in failed. Please try again.");
  }, []);

  function continueWithGoogle() {
    const next = taskReturnPath(new URLSearchParams(window.location.search).get("next"));
    window.location.href = next
      ? `/api/auth/google?next=${encodeURIComponent(next)}`
      : "/api/auth/google";
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const url = mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const body = mode === "login" ? { email, password } : { name, email, password };
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Something went wrong");
      }
      // hard navigation so the session cookie is picked up everywhere
      const next = new URLSearchParams(window.location.search).get("next");
      window.location.href = taskReturnPath(next) ?? "/";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed");
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-full items-center justify-center bg-cu-sidebar px-4">
      <div className="w-full max-w-[380px]">
        <div className="mb-6 flex items-center justify-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-cu-purple text-lg font-bold text-white">C</span>
          <span className="text-xl font-bold text-cu-text">Open ClickUp</span>
        </div>

        <div className="rounded-xl border border-cu-border bg-cu-panel p-6 shadow-sm">
          <h1 className="mb-1 text-lg font-semibold text-cu-text">
            {mode === "login" ? "Welcome back" : "Create your account"}
          </h1>
          <p className="mb-5 text-[13px] text-cu-text-secondary">
            {mode === "login" ? "Log in to your workspace." : "Sign up to get started."}
          </p>

          <button
            type="button"
            onClick={continueWithGoogle}
            className="flex w-full items-center justify-center gap-2 rounded-md border border-cu-border bg-white py-2 text-[14px] font-medium text-[#1f1f1f] hover:bg-gray-50"
          >
            <GoogleIcon />
            Continue with Google
          </button>

          <div className="my-4 flex items-center gap-3 text-[12px] text-cu-text-tertiary">
            <span className="h-px flex-1 bg-cu-border" />
            or
            <span className="h-px flex-1 bg-cu-border" />
          </div>

          <form onSubmit={submit} className="space-y-3">
            {mode === "signup" && (
              <Field label="Name">
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="cu-input"
                  placeholder="Your name"
                />
              </Field>
            )}
            <Field label="Email">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
                className="cu-input"
                placeholder="you@company.com"
              />
            </Field>
            <Field label="Password">
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="cu-input"
                placeholder="••••••••"
              />
            </Field>

            {error && <p className="text-[13px] text-cu-urgent">{error}</p>}

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-md bg-cu-purple py-2 text-[14px] font-medium text-white hover:bg-cu-purple-dark disabled:opacity-50"
            >
              {busy ? "…" : mode === "login" ? "Log In" : "Sign Up"}
            </button>
          </form>

          <button
            onClick={() => { setMode(mode === "login" ? "signup" : "login"); setError(null); }}
            className="mt-4 w-full text-center text-[13px] text-cu-text-secondary hover:text-cu-purple"
          >
            {mode === "login" ? "Don't have an account? Sign up" : "Already have an account? Log in"}
          </button>
        </div>

        {mode === "login" && (
          <p className="mt-4 text-center text-[12px] text-cu-text-tertiary">
            Demo: santiago@clickuppp.dev / password
          </p>
        )}
      </div>
    </div>
  );
}

const GOOGLE_ERRORS: Record<string, string> = {
  google_not_configured: "Google sign-in isn't set up on this server yet.",
  google_cancelled: "Google sign-in was cancelled.",
  google_unverified: "That Google account's email isn't verified.",
  signup_closed: "That Google account isn't allowed here. Ask the workspace owner to add it.",
  google_failed: "Google sign-in failed. Please try again.",
};

function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-medium text-cu-text-secondary">{label}</span>
      {children}
    </label>
  );
}
