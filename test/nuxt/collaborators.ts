import { describe, test, expect } from "vitest";
import {
  patchCollaborator,
  getMe,
  removeCollaborator,
  withTempProject,
  getCollaborators,
  createCollaboratorViaInviteLink,
} from "./helpers";

describe("Collaborators", () => {
  test("project owner can remove collaborator", async () => {
    await withTempProject(async (_user, project, _obs, tokenA) => {
      const { userId } = await createCollaboratorViaInviteLink(
        tokenA,
        project.id,
      );

      const res = await removeCollaborator(tokenA, project.id, userId);
      expect(res.status).toBe(200);
    });
  });

  test("remove collaborator returns 400 or 404 on bad user id", async () => {
    await withTempProject(async (_user, project, _obs, token) => {
      const { userId } = await createCollaboratorViaInviteLink(
        token,
        project.id,
      );

      const resA = await removeCollaborator(token, project.id, userId + "1213");
      expect(resA.status).toBe(400);
      const resB = await removeCollaborator(token, project.id, "abcd1ef");
      expect(resB.status).toBe(400);
      const resC = await removeCollaborator(token, project.id, "");
      expect(resC.status).toBe(404);
    });
  });

  test("user cannot remove other collaborators if user is collaborator", async () => {
    await withTempProject(async (_user, project, _obs, token) => {
      const { userId: user0Id } = await createCollaboratorViaInviteLink(
        token,
        project.id,
      );
      const { token: tokenA } = await createCollaboratorViaInviteLink(
        token,
        project.id,
      );

      const res = await removeCollaborator(tokenA, project.id, user0Id);
      expect(res.status).toBe(403);
    });
  });

  test("collaborator can remove herself as collaborator", async () => {
    await withTempProject(async (_user, project, _obs, token) => {
      const { userId, token: tokenA } = await createCollaboratorViaInviteLink(
        token,
        project.id,
      );

      const res = await removeCollaborator(tokenA, project.id, userId);
      expect(res.status).toBe(200);

      const meRes = await getMe(tokenA);
      const me = await meRes.json();
      expect(me.projectAccess?.length).toBe(0);
    });
  });

  test("owner can patch collaborator", async () => {
    await withTempProject(async (_user, project, _obs, token) => {
      const { userId, token: tokenA } = await createCollaboratorViaInviteLink(
        token,
        project.id,
      );

      const patchRes = await patchCollaborator(token, project.id, userId, {
        role: "OWNER",
      });
      expect(patchRes.status).toBe(200);

      const meRes = await getMe(tokenA);
      const me = await meRes.json();
      expect(me.projectAccess?.length).toBe(1);
      expect(me.projectAccess[0].role).toBe("OWNER");
    });
  });

  test("collaborator cannot patch collaborator (missing permissions)", async () => {
    await withTempProject(async (user, project, _obs, token) => {
      const { token: tokenA } = await createCollaboratorViaInviteLink(
        token,
        project.id,
      );

      const patchRes = await patchCollaborator(
        tokenA,
        project.id,
        user.id,
        { role: "INVITED" },
      );
      expect(patchRes.status).toBe(403);
    });
  });

  test("project owner can list collaborators", async () => {
    await withTempProject(async (_user, project, _obs, tokenA) => {
      await createCollaboratorViaInviteLink(tokenA, project.id);

      const res = await getCollaborators(tokenA, project.id);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(Array.isArray(json?.collaborators)).toBe(true);
      expect(json.collaborators.length).toBe(2);
      const roles = json.collaborators.map(
        (c: Collaborator) => c.role,
      ) as string[];
      expect(roles).toContain("OWNER");
      expect(roles).toContain("INVITED");
    });
  });

  test("collaborator cannot list collaborators", async () => {
    await withTempProject(async (_user, project, _obs, tokenA) => {
      const { token: tokenB } = await createCollaboratorViaInviteLink(
        tokenA,
        project.id,
      );

      const res = await getCollaborators(tokenB, project.id);
      expect(res.status).toBe(403);
    });
  });
});
