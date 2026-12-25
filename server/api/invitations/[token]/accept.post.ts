import { eq } from "drizzle-orm";
import { captureException } from "@sentry/node";
import { users } from "~~/server/drizzle/schema";

export default safeResponseHandler(async (event) => {
  const { user } = await requireUserFromSession(event);
  rateLimit(event, "invitation-accept", { limit: 10, windowMs: 60_000 }, user.id);
  const token = event.context.params?.token ?? "";

  const link = await getProjectInviteLinkByToken(token);
  if (!link) {
    throw createError({
      statusCode: 404,
      statusMessage: "The invite link is invalid or has expired",
    });
  }

  const access = await getProjectAccess(user.id, link.projectId);
  if (access) {
    throw createError({
      statusCode: 409,
      statusMessage: "You already have access to this project",
    });
  }

  const created = await createProjectAccessRequest(link.projectId, user.id);
  if (created) {
    await notifyOwnerOfAccessRequest(link.projectId, link.creatorId, user);
    setResponseStatus(event, 201);
  }
  return { success: true, alreadyRequested: !created };
});

async function notifyOwnerOfAccessRequest(
  projectId: number,
  creatorId: number,
  requester: { id: number; name?: string | null },
) {
  const owner = await db.query.users.findFirst({
    where: eq(users.id, creatorId),
    columns: { email: true, name: true },
  });
  if (!owner?.email) return;

  const project = await getProjectById(projectId, { name: true });
  if (!project) return;

  const config = useRuntimeConfig();
  const reviewUrl =
    config.public.baseUrl + "/projects/" + projectId + "?tab=collaboration";
  const html = accessRequestTemplate(
    owner.name,
    requester.name || "A user",
    project.name,
    reviewUrl,
  );

  try {
    await sendMail(
      owner.email,
      `${requester.name || "A user"} requested access to ${project.name}`,
      html,
    );
  } catch (e) {
    // the request itself succeeded, so only report the failed notification
    captureException(e);
    console.error("Unable to send access request email:", e);
  }
}
