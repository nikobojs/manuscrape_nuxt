export default safeResponseHandler(async (event) => {
  const { user } = await requireUserFromSession(event);
  await ensureURLResourceAccess(event, user);
  const projectId = parseIntParam(event.context.params?.projectId);
  const tagId = parseIntParam(event.context.params?.tagId);
  const usageCount = await countTagUsageInProject(tagId, projectId);
  return { usageCount };
});
