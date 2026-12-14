// Works out the Postgres connection settings from the environment.
//
// You can set DATABASE_URL (and DIRECT_URL for migrations) by hand, or let the
// Supabase integration for Vercel fill them in. That integration names them
// POSTGRES_PRISMA_URL, POSTGRES_URL and POSTGRES_URL_NON_POOLING instead, so
// both sets of names are read here.

const STRIP_PARAMS = ["sslmode", "pgbouncer", "supa", "workaround", "connect_timeout", "uselibpqcompat"];

function env(name: string): string | undefined {
  const value = process.env[name];
  return value && value.trim() ? value.trim() : undefined;
}

/** URL the app uses at runtime (Supabase transaction pooler, port 6543). */
export function runtimeDatabaseUrl(): string | undefined {
  return env("DATABASE_URL") ?? env("POSTGRES_PRISMA_URL") ?? env("POSTGRES_URL");
}

/**
 * Options for the pg driver. The query string is cleaned because pg treats
 * sslmode=require as full certificate checking, which Supabase's pooler
 * certificate does not pass in Node; encryption stays on through `ssl`.
 */
export function pgPoolConfig(): { connectionString?: string; ssl?: { rejectUnauthorized: boolean } } {
  const raw = runtimeDatabaseUrl();
  if (!raw) return { connectionString: raw };
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    return { connectionString: raw };
  }
  const sslmode = url.searchParams.get("sslmode");
  for (const p of STRIP_PARAMS) url.searchParams.delete(p);
  const wantsSsl =
    url.hostname.endsWith(".supabase.com") ||
    url.hostname.endsWith(".supabase.co") ||
    (sslmode !== null && sslmode !== "disable");
  return wantsSsl
    ? { connectionString: url.toString(), ssl: { rejectUnauthorized: false } }
    : { connectionString: url.toString() };
}
