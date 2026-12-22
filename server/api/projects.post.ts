import { NewProjectSchema } from "#shared/schemas/NewProject";

// TODO: prettify code
export default safeResponseHandler(async (event) => {
  const { user: _user } = await requireUserFromSession(event);

  const body = await readBody(event);
  const newProject = await NewProjectSchema.validate(body);

  const fieldLabels = newProject.fields.map((f) => f.label);

  if (newProject.fields.length === 0) {
    throw createError({
      statusMessage: "Cannot create a project without fields",
      statusCode: 400,
    });
  }

  if (fieldLabels.length !== new Set(fieldLabels).size) {
    throw createError({
      statusMessage: "Two fields cannot have an identical label",
      statusCode: 400,
    });
  }

  const fieldIndexes = newProject.fields.map((f) => f.index);
  const uniqueFieldIndexes = new Set([...fieldIndexes]);
  if (fieldIndexes.length !== uniqueFieldIndexes.size) {
    throw createError({
      statusMessage: `Two fields cannot have an identical index: ${fieldIndexes.join(",")}`,
      statusCode: 400,
    });
  }
  const user = await getFullUserById(_user.id);

  let createdProject;
  try {
    await db.transaction(async (tx) => {
      createdProject = await createProject(tx, {
        name: newProject.name,
        description: newProject.description,
        authorId: user.id,
      });

      await createProjectAccess(
        tx,
        user.id,
        createdProject.id,
        getCollaboratorName(user),
        "OWNER",
      );

      // get the updated fields to ensure indexes are ok
      const updatedFields = await createProjectFields(
        tx,
        createdProject.id,
        newProject.fields,
      );

      // verify and update indexes if needed
      await updateProjectFieldIndexes(tx, updatedFields);
    });

    setResponseStatus(event, 201);
    return createdProject;
  } catch (e) {
    console.error(e);
    reportError(e);
    throw createError({
      message: "Unable to create project",
      statusCode: 500,
    });
  }
});
