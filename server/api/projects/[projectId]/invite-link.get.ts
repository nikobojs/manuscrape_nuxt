export default safeResponseHandler(async (event) => {
  const { user } = await requireUserFromSession(event);
  await ensureURLResourceAccess(event, user, ["OWNER"]);
  const projectId = parseIntParam(event.context.params?.projectId);

  const link = await getActiveProjectInviteLink(projectId);
  return { active: !!link, expiresAt: link?.expiresAt ?? null };
});
