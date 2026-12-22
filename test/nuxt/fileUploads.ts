import { describe, test, expect } from "vitest";
import { eq } from "drizzle-orm";
import {
  withTempProject,
  createObservation,
  uploadFileToObservation,
  getObservationFile,
  deleteObservationFile,
  validTestImage0,
  db,
} from "./helpers";
import { fileUploads } from "../../server/drizzle/schema";

describe("File uploads", () => {
  test("file can be uploaded, fetched and deleted on a draft observation", async () => {
    await withTempProject(
      async (_user, project, _obs, token) => {
        const obsRes = await createObservation(token, project.id);
        expect(obsRes.status).toBe(201);
        const obsId = (await obsRes.json())?.id;
        expect(typeof obsId).toBe("number");

        const uploadRes = await uploadFileToObservation(
          token,
          project.id,
          obsId,
          new File([validTestImage0], "test.png", { type: "image/png" }),
        );
        expect(uploadRes.status).toBe(200);
        const uploadJson = await uploadRes.json();
        expect(uploadJson?.success).toBe(true);

        const file = (
          await db
            .select()
            .from(fileUploads)
            .where(eq(fileUploads.observationId, obsId))
        )[0];
        expect(file).toBeTruthy();
        expect(file!.originalName).toBe("test.png");

        const getRes = await getObservationFile(
          token,
          project.id,
          obsId,
          file!.id,
        );
        expect(getRes.status).toBe(200);
        expect(getRes.headers.get("content-type")).toBe("image/png");

        const deleteRes = await deleteObservationFile(
          token,
          project.id,
          obsId,
          file!.id,
        );
        expect(deleteRes.status).toBe(204);

        const getDeletedRes = await getObservationFile(
          token,
          project.id,
          obsId,
          file!.id,
        );
        expect(getDeletedRes.status).toBe(404);
      },
      undefined,
      undefined,
      undefined,
      undefined,
      false,
    );
  });

  test("file cannot be uploaded with an invalid type", async () => {
    await withTempProject(
      async (_user, project, _obs, token) => {
        const obsRes = await createObservation(token, project.id);
        const obsId = (await obsRes.json())?.id;

        const uploadRes = await uploadFileToObservation(
          token,
          project.id,
          obsId,
          new File([validTestImage0], "test.sh", { type: "text/x-shellscript" }),
        );
        expect(uploadRes.status).toBe(400);
      },
      undefined,
      undefined,
      undefined,
      undefined,
      false,
    );
  });
});
