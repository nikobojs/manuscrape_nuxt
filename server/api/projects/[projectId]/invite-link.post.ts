import { daysInFuture } from "#shared/utils/datetime";
import { INVITE_LINK_EXPIRY_OPTIONS } from "~~/server/utils/projectInviteLinks";

export default safeResponseHandler(async (event) => {
  const { user } = await requireUserFromSession(event);
  rateLimit(event, "invite-link", { limit: 10, windowMs: 60_000 }, user.id);
  await ensureURLResourceAccess(event, user, ["OWNER"]);
  const projectId = parseIntParam(event.context.params?.projectId);
  const body = await readBody(event);

  const expiresInDays = body?.expiresInDays;
  if (!INVITE_LINK_EXPIRY_OPTIONS.includes(expiresInDays)) {
    throw createError({
      statusCode: 400,
      statusMessage: "expiresInDays must be one of 1, 7 or 30",
    });
  }

  const access = await ensureProjectAccess(user.id, projectId);
  if (access.role !== "OWNER") {
    throw createError({
      statusCode: 403,
      statusMessage:
        "You do not have the required project permissions to create an invite link",
    });
  }

  const expiresAt = daysInFuture(expiresInDays);
  const { token } = await createProjectInviteLink(
    projectId,
    user.id,
    expiresAt,
  );

  setResponseStatus(event, 201);
  // the frontend builds the full url from the browser origin, so the
  // link is always correct for the environment the owner is using
  return { token, expiresAt };
});
