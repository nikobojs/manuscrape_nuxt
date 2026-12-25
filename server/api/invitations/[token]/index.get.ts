import { and, eq } from "drizzle-orm";
import { projectAccessRequests } from "~~/server/drizzle/schema";

export default safeResponseHandler(async (event) => {
  // generous: a whole class may open the same invite link at once
  rateLimit(event, "invitation-lookup", { limit: 600, windowMs: 60_000 });
  const token = event.context.params?.token ?? "";
  const user = await getUserFromSession(event);

  const link = await getProjectInviteLinkByToken(token);
  if (!link) {
    throw createError({
      statusCode: 404,
      statusMessage: "The invite link is invalid or has expired",
    });
  }

  // unauthenticated users only learn that the link works, not which project
  if (!user) {
    return { valid: true, authenticated: false };
  }

  const project = await getProjectById(link.projectId, { id: true, name: true });
  if (!project) {
    throw createError({
      statusCode: 404,
      statusMessage: "The invite link is invalid or has expired",
    });
  }

  const access = await getProjectAccess(user.id, link.projectId);
  let alreadyRequested = false;
  if (!access) {
    const request = await db.query.projectAccessRequests.findFirst({
      where: and(
        eq(projectAccessRequests.projectId, link.projectId),
        eq(projectAccessRequests.userId, user.id),
      ),
      columns: { id: true },
    });
    alreadyRequested = request !== undefined;
  }

  return {
    valid: true,
    authenticated: true,
    projectId: link.projectId,
    projectName: project.name,
    alreadyMember: access !== undefined,
    alreadyRequested,
  };
});
