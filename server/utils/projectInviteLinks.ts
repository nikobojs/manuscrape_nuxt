import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lte } from "drizzle-orm";
import { projectInviteLinks } from "../drizzle/schema";

export const INVITE_LINK_EXPIRY_OPTIONS = [1, 7, 30] as const;

export function generateInviteToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashInviteToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

// replaces any existing link, so a project has at most one active link
export async function createProjectInviteLink(
  projectId: number,
  creatorId: number,
  expiresAt: Date,
): Promise<{ token: string; expiresAt: Date }> {
  const token = generateInviteToken();
  const tokenHash = hashInviteToken(token);

  await db.transaction(async (tx) => {
    await tx
      .delete(projectInviteLinks)
      .where(eq(projectInviteLinks.projectId, projectId));
    await tx.insert(projectInviteLinks).values({
      projectId,
      creatorId,
      tokenHash,
      expiresAt,
    });
  });

  return { token, expiresAt };
}

export async function getActiveProjectInviteLink(projectId: number) {
  const link = await db.query.projectInviteLinks.findFirst({
    where: and(
      eq(projectInviteLinks.projectId, projectId),
      gt(projectInviteLinks.expiresAt, new Date()),
    ),
    columns: { createdAt: true, expiresAt: true },
  });
  return link ?? null;
}

export async function getProjectInviteLinkByToken(token: string) {
  const tokenHash = hashInviteToken(token);
  const link = await db.query.projectInviteLinks.findFirst({
    where: eq(projectInviteLinks.tokenHash, tokenHash),
    columns: {
      id: true,
      projectId: true,
      creatorId: true,
      expiresAt: true,
    },
  });
  if (!link) {
    console.debug(
      "invite link lookup: no link found for token prefix",
      `"${token.slice(0, 8)}" (length ${token.length})`,
    );
    return null;
  }
  if (link.expiresAt.getTime() <= Date.now()) {
    console.debug(
      "invite link lookup: link expired at",
      link.expiresAt.toISOString(),
    );
    return null;
  }
  return link;
}

export async function deleteProjectInviteLink(projectId: number) {
  return db
    .delete(projectInviteLinks)
    .where(eq(projectInviteLinks.projectId, projectId));
}

export function removeExpiredProjectInviteLinks() {
  return db
    .delete(projectInviteLinks)
    .where(lte(projectInviteLinks.expiresAt, new Date()))
    .returning({ id: projectInviteLinks.id });
}
