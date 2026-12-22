import { toAsciiSafeFilename } from "#shared/utils/ascii";

export default safeResponseHandler(async (event) => {
  const { user } = await requireUserFromSession(event);
  const params = event.context.params;
  await ensureURLResourceAccess(event, user);
  const observationId = parseIntParam(params?.observationId);
  const fileId = parseIntParam(params?.fileId);

  const file = await getFileUploadById(fileId, {
    id: true,
    originalName: true,
    observationId: true,
    filePath: true,
    isS3: true,
    mimetype: true,
  });

  if (!file || file?.observationId !== observationId) {
    throw createError({
      statusCode: 404,
      statusMessage: "File was not found",
    });
  }

  if (typeof file?.filePath !== "string") {
    throw createError({
      statusCode: 400,
      statusMessage: "File wasn't uploaded correctly",
    });
  }

  const fname = encodeURIComponent(file.originalName);
  const asciiSafe = toAsciiSafeFilename(file.originalName);
  setHeader(event, "Content-Type", file.mimetype);
  setHeader(
    event,
    "Content-Disposition",
    `inline; filename="${asciiSafe}"; filename*=UTF-8''${fname}`,
  );

  const { readable, s3 } = await getUpload(file.filePath, file.isS3);

  // clean up open sockets just in case
  readable.on("end", () => {
    if (s3) s3.destroy();
  });
  readable.on("close", () => {
    if (s3) s3.destroy();
  });

  return readable;
});
