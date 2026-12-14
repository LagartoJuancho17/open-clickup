import { prisma } from "@/lib/db";
import { ApiError } from "@/lib/api-helpers";
import { colorFromString } from "@/lib/utils";

/** Emails listed in ALLOWED_EMAILS (comma or space separated), lower-cased. */
function allowedEmails(): Set<string> {
  return new Set(
    (process.env.ALLOWED_EMAILS ?? "")
      .split(/[\s,]+/)
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  );
}

/**
 * Who may create a new account: the very first user (who sets up the
 * workspace), anyone listed in ALLOWED_EMAILS, or anyone when OPEN_SIGNUP=true.
 * Everyone else is refused, so a public deployment isn't open to strangers.
 */
export async function canCreateAccount(email: string): Promise<boolean> {
  if (process.env.OPEN_SIGNUP === "true") return true;
  if (allowedEmails().has(email.toLowerCase())) return true;
  return (await prisma.user.count()) === 0;
}

/**
 * Create a user and put them in the workspace. On a fresh database (no seed)
 * the first user creates the workspace and becomes its OWNER.
 */
export async function createAccount(input: {
  name: string;
  email: string;
  passwordHash?: string | null;
  avatarUrl?: string | null;
}) {
  const email = input.email.toLowerCase();
  if (!(await canCreateAccount(email))) {
    throw new ApiError(403, "Sign-ups are closed. Ask the workspace owner to enable them.");
  }

  const user = await prisma.user.create({
    data: {
      name: input.name,
      email,
      passwordHash: input.passwordHash ?? null,
      avatarUrl: input.avatarUrl ?? null,
      color: colorFromString(email),
    },
  });

  const workspace = await prisma.workspace.findFirst({ orderBy: { createdAt: "asc" } });
  if (workspace) {
    await prisma.workspaceMember.create({
      data: { workspaceId: workspace.id, userId: user.id, role: "MEMBER" },
    });
  } else {
    await prisma.workspace.create({
      data: {
        name: process.env.WORKSPACE_NAME?.trim() || `${input.name}'s Workspace`,
        members: { create: { userId: user.id, role: "OWNER" } },
      },
    });
  }
  return user;
}
