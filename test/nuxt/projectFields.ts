import { describe, test, expect } from "vitest";
import {
  withTempProject,
  withTempUser,
  getMe,
  inviteToProject,
  patchField,
  deleteField,
  moveField,
  createField,
  getObservations,
  reorderFields,
} from "./helpers";

describe("Project fields", () => {
  test("project owner can create field label", async () => {
    await withTempProject(async (user, project, _obs, token) => {
      // ensure projectId is a number
      const projectId = project.id;
      expect(projectId).toBeTypeOf("number");

      const newField = {
        choices: ["awd", "d"],
        index: 2,
        label: "asdasd",
        required: false,
        type: "MULTIPLE_CHOICE_ADD",
      };

      // get the number of fields to verify it gets created
      const fieldLength = project.fields.length;

      const res = await createField(token, projectId, newField);
      expect(res.status).toBe(201);

      // get updated project to verify the field was deleted
      const meRes = await getMe(token);
      const meJson = await meRes.json();
      const updatedProject = meJson?.projectAccess?.find(
        (a: any) => a.projectId === projectId,
      )?.project as FullProject;
      expect(updatedProject).toBeTruthy();
      expect(updatedProject.fields.length).toEqual(fieldLength + 1);
    });
  });

  test("project owner can delete field label", async () => {
    await withTempProject(async (user, project, _obs, token) => {
      // ensure projectId is a number
      const projectId = project.id;
      expect(projectId).toBeTypeOf("number");

      // ensure project has a field with a valid id
      const fieldId = project.fields?.[0]?.id;
      expect(fieldId).toBeTypeOf("number");

      // get the number of fields to verify it gets deleted
      const fieldLength = project.fields.length;

      // delete field
      const res = await deleteField(token, projectId, fieldId!);
      expect(res.status).toBe(204);

      // get updated project to verify the field was deleted
      const meRes = await getMe(token);
      const meJson = await meRes.json();
      const updatedProject = meJson?.projectAccess?.find(
        (a: any) => a.projectId === projectId,
      )?.project as FullProject;
      expect(updatedProject).toBeTruthy();
      expect(updatedProject.fields.length).toEqual(fieldLength - 1);
    });
  });

  test("deleting a field removes its data from observations", async () => {
    await withTempProject(async (user, project, observations, token) => {
      const projectId = project.id;

      // find the "Text field" parameter, which test observations have data for
      const field = project.fields.find((f) => f.label === "Text field");
      expect(field).toBeTruthy();

      // sanity: all observations have data for the field before deletion
      for (const obs of observations) {
        expect(obs.data).toHaveProperty("Text field");
      }

      // delete the field
      const res = await deleteField(token, projectId, field!.id);
      expect(res.status).toBe(204);

      // refetch observations and ensure the field data was removed
      const obsRes = await getObservations(token, projectId);
      expect(obsRes.status).toBe(200);
      const obsJson = await obsRes.json();
      expect(obsJson.observations.length).toBe(observations.length);

      for (const obs of obsJson.observations) {
        // the deleted parameter's data must be gone
        expect(obs.data).not.toHaveProperty("Text field");
        // unrelated data must be untouched
        expect(obs.data).toHaveProperty("Date time field");
      }
    });
  });

  test("project owner can patch field label", async () => {
    await withTempProject(async (user, project, _obs, token) => {
      // ensure projectId is a number
      const projectId = project.id;
      expect(projectId).toBeTypeOf("number");

      // ensure project has a field with a valid id
      const fieldId = project.fields?.[0]?.id;
      expect(fieldId).toBeTypeOf("number");

      // patch field
      const label = "test-1234-label";
      const res = await patchField(token, projectId, fieldId!, { label });
      expect(res.status).toBe(204);

      // refetch project
      const meRes = await getMe(token);
      const meJson = await meRes.json();
      const updatedProject = meJson?.projectAccess?.find(
        (a: any) => a.projectId === projectId,
      )?.project as FullProject;
      expect(updatedProject).toBeTruthy();

      // verify field was updated
      const updatedField = updatedProject.fields.find((f) => f.id === fieldId);
      expect(updatedField).toBeTruthy();
      expect(updatedField?.label).toBe(label);
    });
  });

  test("renaming a field renames its data in observations", async () => {
    await withTempProject(async (user, project, observations, token) => {
      const projectId = project.id;

      // find the "Text field" parameter, which test observations have data for
      const field = project.fields.find((f) => f.label === "Text field");
      expect(field).toBeTruthy();

      // all observations have data for the field before renaming
      for (const obs of observations) {
        expect(obs.data).toHaveProperty("Text field");
      }

      // rename the field
      const newLabel = "Renamed text field";
      const res = await patchField(token, projectId, field!.id, {
        label: newLabel,
      });
      expect(res.status).toBe(204);

      // refetch observations and ensure the data key was renamed
      const obsRes = await getObservations(token, projectId);
      expect(obsRes.status).toBe(200);
      const obsJson = await obsRes.json();
      expect(obsJson.observations.length).toBe(observations.length);

      // map old values to observation ids, to verify values are preserved
      const oldValueById = new Map(
        observations.map((o) => [o.id, o.data?.["Text field"]]),
      );

      for (const obs of obsJson.observations) {
        // the old key must be gone and the value moved to the new key
        expect(obs.data).not.toHaveProperty("Text field");
        expect(obs.data).toHaveProperty(newLabel);
        // unrelated data must be untouched
        expect(obs.data).toHaveProperty("Date time field");
        // the renamed value must be the observation's original value
        expect(obs.data[newLabel]).toBe(oldValueById.get(obs.id));
      }
    });
  });

  test("collaborator gets 401 when patching field label", async () => {
    const collaboratorEmail = "collaborator-patch-field-0@codecollective.dk";

    await withTempProject(async (user, project, _obs, token) => {
      // ensure projectId is a number
      const projectId = project.id;
      expect(projectId).toBeTypeOf("number");

      // ensure project has a field with a valid id
      const fieldId = project.fields?.[0]?.id;
      expect(fieldId).toBeTypeOf("number");

      // invite future collaborator
      const inviteRes = await inviteToProject(token, project.id, {
        email: collaboratorEmail,
      });
      expect(inviteRes.status).toBe(201);

      await withTempUser(async (user2, tokenB) => {
        // patch field as collaborator
        const label = "test-1234-label";
        const res = await patchField(tokenB, projectId, fieldId!, { label });
        expect(res.status).toBe(403);

        // refetch project as collaborator
        const meRes = await getMe(tokenB);
        const meJson = await meRes.json();
        const updatedProject = meJson?.projectAccess?.find(
          (a: any) => a.projectId === projectId,
        )?.project as FullProject;
        expect(updatedProject).toBeTruthy();

        // verify field exists but wasn't updated
        const updatedField = updatedProject.fields.find(
          (f) => f.id === fieldId,
        );
        expect(updatedField).toBeTruthy();
        expect(updatedField?.label).not.toBe(label);
      }, collaboratorEmail);
    });
  });

  test("a wrong project field index patch fixes itself", async () => {
    await withTempProject(async (user, project, _obs, token) => {
      // ensure projectId is a number
      const projectId = project.id;
      expect(projectId).toBeTypeOf("number");

      // ensure project has a field with a valid id
      const fieldId = project.fields?.[0]?.id;
      expect(fieldId).toBeTypeOf("number");

      // patch field
      const index = 999;
      const res = await patchField(token, projectId, fieldId!, { index });
      expect(res.status).toBe(204);

      // refetch project
      const meRes = await getMe(token);
      const meJson = await meRes.json();
      const updatedProject = meJson?.projectAccess?.find(
        (a: any) => a.projectId === projectId,
      )?.project as FullProject;
      expect(updatedProject).toBeTruthy();

      // verify field was updated and corrected to amount of fields minus one
      const updatedField = updatedProject.fields.find((f) => f.id === fieldId);
      expect(updatedField).toBeTruthy();
      expect(updatedField?.index).toBe(project.fields.length - 1);
    });
  });

  test("no user can patch other users' project fields", async () => {
    await withTempUser(async (user1, token1) => {
      await withTempProject(async (user2, project, _obs, token2) => {
        // ensure project has a field with a valid id
        const fieldId = project.fields?.[0]?.id;
        expect(fieldId).toBeTypeOf("number");

        // patch project as user1 and expect 403
        const label = "abcdefg";
        const res = await patchField(token1, project.id, fieldId!, { label });
        expect(res.status).toBe(403);
      });
    });
  });

  test("empty project field patch returns 400", async () => {
    await withTempProject(async (user, project, _obs, token) => {
      // ensure project has a field with a valid id
      const fieldId = project.fields?.[0]?.id;
      expect(fieldId).toBeTypeOf("number");

      // patch project with an empty object
      const res = await patchField(token, project.id, fieldId!, {});
      expect(res.status).toBe(400);
    });
  });

  test("can move top project field down", async () => {
    await withTempProject(async (user, project, _obs, token) => {
      // sort fields by index and retrieve top and bot field
      const sortedFields = project.fields.sort((a, b) =>
        a.index > b.index ? 1 : -1,
      );
      const topField = sortedFields[0]!;
      const botField = sortedFields[sortedFields.length - 1]!;

      // expect the sorting to be working as expected (top field has lowest index)
      expect(topField.index).toBeLessThan(botField.index);

      // try moving field downwards and expect success
      const res = await moveField(token, project.id, topField.id, {
        up: false,
      });
      expect(res.status).toBe(204);
    });
  });

  test("cannot move top project field up", async () => {
    await withTempProject(async (user, project, _obs, token) => {
      // sort fields by index and retrieve top field
      const sortedFields = project.fields.sort((a, b) =>
        a.index > b.index ? 1 : -1,
      );
      const topField = sortedFields[0]!;

      // patch project with an empty object
      const res = await moveField(token, project.id, topField.id, { up: true });
      expect(res.status).toBe(400);
    });
  });

  test("can move bot project field up", async () => {
    await withTempProject(async (user, project, _obs, token) => {
      // sort fields by index and retrieve top and bot field
      const sortedFields = project.fields.sort((a, b) =>
        a.index > b.index ? 1 : -1,
      );
      const botField = sortedFields[sortedFields.length - 1]!;

      // try moving field downwards and expect success
      const res = await moveField(token, project.id, botField.id, { up: true });
      expect(res.status).toBe(204);
    });
  });

  test("cannot move bot project field down", async () => {
    await withTempProject(async (user, project, _obs, token) => {
      // sort fields by index and retrieve top field
      const sortedFields = project.fields.sort((a, b) =>
        a.index > b.index ? 1 : -1,
      );
      const botField = sortedFields[sortedFields.length - 1]!;

      // patch project with an empty object
      const res = await moveField(token, project.id, botField.id, {
        up: false,
      });
      expect(res.status).toBe(400);
    });
  });

  test("project owner can reorder fields", async () => {
    await withTempProject(async (user, project, _obs, token) => {
      const sortedFields = [...project.fields].sort((a, b) =>
        a.index > b.index ? 1 : -1,
      );

      const fieldIndexes = sortedFields
        .slice()
        .reverse()
        .map((f, i) => ({ id: f.id, index: i }));
      const res = await reorderFields(token, project.id, fieldIndexes);
      expect(res.status).toBe(204);

      const meRes = await getMe(token);
      const meJson = await meRes.json();
      const updatedProject = meJson?.projectAccess?.find(
        (a: any) => a.projectId === project.id,
      )?.project as FullProject;
      const updatedFields = [...updatedProject.fields].sort((a, b) =>
        a.index > b.index ? 1 : -1,
      );
      const beforeLabels = sortedFields.map((f) => f.label);
      const afterLabels = updatedFields.map((f) => f.label);
      expect(afterLabels).toEqual(beforeLabels.slice().reverse());
    });
  });

  test("collaborator cannot reorder fields", async () => {
    const collaboratorEmail = "collaborator-reorder-0@codecollective.dk";
    await withTempProject(async (user, project, _obs, tokenA) => {
      const inviteRes = await inviteToProject(tokenA, project.id, {
        email: collaboratorEmail,
      });
      expect(inviteRes.status).toBe(201);
      await withTempUser(async (_user2, tokenB) => {
        const fieldIndexes = project.fields.map((f) => ({
          id: f.id,
          index: f.index,
        }));
        const res = await reorderFields(tokenB, project.id, fieldIndexes);
        expect(res.status).toBe(403);
      }, collaboratorEmail);
    });
  });
});
