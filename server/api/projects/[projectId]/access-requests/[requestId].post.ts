import { and, eq } from "drizzle-orm";
import {
  projectAccesses,
  projectAccessRequests,
  projects,
  users,
} from "~~/server/drizzle/schema";

export default safeResponseHandler(async (event) => {
  const { user } = await requireUserFromSession(event);
  await ensureURLResourceAccess(event, user, ["OWNER"]);
  const projectId = parseIntParam(event.context.params?.projectId);
  const requestId = parseIntParam(event.context.params?.requestId);

  const access = await ensureProjectAccess(user.id, projectId);
  if (access.role !== "OWNER") {
    throw createError({
      statusCode: 403,
      statusMessage:
        "You do not have the required project permissions to accept access requests",
    });
  }

  const request = await getProjectAccessRequest(requestId, projectId);
  if (!request) {
    throw createError({
      statusCode: 404,
      statusMessage: "Access request not found",
    });
  }

  const limitReached = await db.transaction(async (tx) => {
    const project = await tx.query.projects.findFirst({
      where: eq(projects.id, projectId),
      columns: { maximumAllowedCollaborators: true },
    });
    const collaborators = await tx.query.projectAccesses.findMany({
      where: and(
        eq(projectAccesses.projectId, projectId),
        eq(projectAccesses.role, "INVITED"),
      ),
      columns: { userId: true },
    });
    if (!project || collaborators.length >= project.maximumAllowedCollaborators) {
      return true;
    }

    const requester = await tx.query.users.findFirst({
      where: eq(users.id, request.userId),
      columns: { name: true },
    });
    await createProjectAccess(
      tx,
      request.userId,
      projectId,
      requester?.name || "Anonymous",
      "INVITED",
    );
    await tx
      .delete(projectAccessRequests)
      .where(eq(projectAccessRequests.id, requestId));
    return false;
  });

  if (limitReached) {
    throw createError({
      statusCode: 409,
      statusMessage:
        "Project has reached its maximum number of collaborators",
    });
  }

  return { success: true };
});
