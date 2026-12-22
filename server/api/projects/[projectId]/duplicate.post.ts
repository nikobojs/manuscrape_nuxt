import type { NuxtError } from "nuxt/app";
import { DuplicateProjectSchema } from "#shared/schemas/DuplicateProject";

export default safeResponseHandler(async (event) => {
  const { user: _user } = await requireUserFromSession(event);
  await ensureURLResourceAccess(event, _user, ["OWNER", "INVITED"]);

  // get integer parameters
  const projectId = parseIntParam(event.context.params?.projectId);

  // get newName from body and trim it
  const body = await readBody(event);
  let { name: newName } = await DuplicateProjectSchema.validate(body);
  newName = newName.trim();
  const user = await getFullUserById(_user.id);

  // get source project we want to duplicate from
  const [sourceProject] = await getSmallProjects([projectId]);

  // ensure source project exists
  if (!sourceProject) {
    throw createError({
      statusCode: 404,
      statusMessage: "Project could not be found",
    } as Partial<NuxtError>);
  }

  // ensure new project name differs from source project name
  // TODO: maybe enforce unique project names at some point
  if (sourceProject.name === newName) {
    throw createError({
      statusCode: 400,
      statusMessage:
        "The name of a project duplicate must differ from the source project",
    });
  }

  // create new fields lists (whitelists what to copy)
  const newFields = sourceProject.fields.map((f) => {
    return {
      choices: deserializeChoices(f.choices),
      index: f.index,
      createdAt: new Date(),
      label: f.label,
      type: f.type,
      required: f.required,
    };
  });

  // prepare new project
  const newProject = {
    name: newName,
    createdAt: new Date(),
    authorId: user.id,
  };

  try {
    // create project, fields, ownership and dynamic fields atomically
    const createdProjectId = await db.transaction(async (tx) => {
      // execute projects table insert query
      const { id } = await createProject(tx, newProject);

      // create project fields
      const createdFields = await createProjectFields(tx, id, newFields);

      // add ownership of duplicated project
      await createProjectAccess(tx, user.id, id, getCollaboratorName(user), "OWNER");

      // copy dynamic fields if there are any
      if (sourceProject.dynamicFields.length > 0) {
        // pair the created fields with their labels, to copy dynamic fields
        const fieldsWithLabels = newFields.map((f, i) => ({
          id: createdFields[i]!.id,
          label: f.label,
        }));

        // prepare the new dynamic fields
        const newDynamicFields = sourceProject.dynamicFields.map((f) => ({
          field0Id: getNewFieldId(
            f.field0Id,
            sourceProject.fields as { id: number; label: string }[],
            fieldsWithLabels,
          ).id,
          field1Id: getNewFieldId(
            f.field1Id,
            sourceProject.fields as { id: number; label: string }[],
            fieldsWithLabels,
          ).id,
          label: f.label,
          operator: f.operator,
          projectId: id,
        }));

        await createDynamicFields(tx, id, newDynamicFields);
      }

      return id;
    });

    // fetch the project we just created (readable now that the
    // transaction has committed)
    const [createdProject] = await getSmallProjects([createdProjectId]);

    // ensure the project query returned something
    if (!createdProject || typeof createdProject.id !== "number") {
      throw createError({
        statusCode: 500,
        statusMessage: "Project was unreachable after creation",
      });
    }

    // return 201 with created project in body
    setResponseStatus(event, 201);
    return createdProject;
  } catch (e) {
    reportError(e);
    console.error(e);
    throw createError({
      message: "Unexpected error when duplicating project",
      statusCode: 500,
    });
  }
});
