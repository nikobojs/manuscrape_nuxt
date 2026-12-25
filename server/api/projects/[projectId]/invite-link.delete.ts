export default safeResponseHandler(async (event) => {
  const { user } = await requireUserFromSession(event);
  await ensureURLResourceAccess(event, user, ["OWNER"]);
  const projectId = parseIntParam(event.context.params?.projectId);

  const access = await ensureProjectAccess(user.id, projectId);
  if (access.role !== "OWNER") {
    throw createError({
      statusCode: 403,
      statusMessage:
        "You do not have the required project permissions to revoke the invite link",
    });
  }

  await deleteProjectInviteLink(projectId);
  return { success: true };
});
