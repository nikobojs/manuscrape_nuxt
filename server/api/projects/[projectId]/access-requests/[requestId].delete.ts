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
        "You do not have the required project permissions to reject access requests",
    });
  }

  const request = await getProjectAccessRequest(requestId, projectId);
  if (!request) {
    throw createError({
      statusCode: 404,
      statusMessage: "Access request not found",
    });
  }

  await deleteProjectAccessRequest(requestId, projectId);
  return { success: true };
});
