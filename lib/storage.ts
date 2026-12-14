import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

// File storage for attachments and avatars.
//
// On Vercel the server's disk is not kept between requests, so files go to a
// Supabase Storage bucket when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are
// set. Without them (local development) files are written to public/uploads.

const SUPABASE_URL = process.env.SUPABASE_URL?.replace(/\/+$/, "");
// SUPABASE_SECRET_KEY is the newer name the Supabase integration may set.
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY;
const BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "uploads";
const LOCAL_DIR = path.join(process.cwd(), "public", "uploads");

function useSupabase(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_KEY);
}

function publicPrefix(): string {
  return `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/`;
}

/** Stores a file and returns the URL to save in the database. */
export async function saveUpload(name: string, bytes: Buffer, mime: string): Promise<string> {
  if (useSupabase()) {
    const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${encodeURIComponent(name)}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${SUPABASE_KEY}`,
        apikey: SUPABASE_KEY as string,
        "Content-Type": mime || "application/octet-stream",
        "x-upsert": "false",
      },
      body: new Uint8Array(bytes),
    });
    if (!res.ok) {
      throw new Error(`Supabase Storage upload failed (${res.status}): ${await res.text()}`);
    }
    return `${publicPrefix()}${encodeURIComponent(name)}`;
  }

  if (process.env.VERCEL) {
    throw new Error("File uploads on Vercel need SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY");
  }
  await mkdir(LOCAL_DIR, { recursive: true });
  await writeFile(path.join(LOCAL_DIR, name), bytes);
  return `/uploads/${name}`;
}

/** Best-effort removal of a file stored by saveUpload. */
export async function deleteUpload(url: string): Promise<void> {
  if (url.startsWith("/uploads/")) {
    const fileName = path.basename(url);
    await unlink(path.join(LOCAL_DIR, fileName)).catch(() => {});
    return;
  }
  if (useSupabase() && url.startsWith(publicPrefix())) {
    const name = url.slice(publicPrefix().length);
    await fetch(`${SUPABASE_URL}/storage/v1/object/${BUCKET}/${name}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${SUPABASE_KEY}`, apikey: SUPABASE_KEY as string },
    }).catch(() => {});
  }
}
