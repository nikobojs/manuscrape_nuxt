import { describe, test, expect } from "vitest";
import {
  testProject,
  withTempUser,
  createProject,
  getMe,
  db,
  withTempProject,
  createInviteLink,
  getInviteLink,
  revokeInviteLink,
  getInvitation,
  acceptInvitation,
  confirmAccessRequest,
  rejectAccessRequest,
  inviteTokenFromResponse,
  getCollaborators,
} from "./helpers";
import { daysInFuture } from "../../shared/utils/datetime";
import { projects, projectInviteLinks } from "../../server/drizzle/schema";
import { eq } from "drizzle-orm";

describe("Invite links", () => {
  test("owner can create and regenerate an invite link", async () => {
    await withTempProject(async (_user, project, _obs, token) => {
      const res = await createInviteLink(token, project.id, 30);
      const json = await res.json();
      expect(res.status, json?.statusMessage).toBe(201);
      expect(typeof json.token).toBe("string");
      expect(json.token.length).toBeGreaterThan(20);
      expect(json.expiresAt).toBeTruthy();

      const urlToken = json.token;
      const invitationRes = await getInvitation(urlToken);
      expect(invitationRes.status).toBe(200);

      // regenerate invalidates the previous link
      const res2 = await createInviteLink(token, project.id, 1);
      expect(res2.status).toBe(201);
      const oldRes = await getInvitation(urlToken);
      expect(oldRes.status).toBe(404);
      const newRes = await getInvitation(
        await inviteTokenFromResponse(res2),
      );
      expect(newRes.status).toBe(200);
    });
  });

  test("invite link expiry options are enforced", async () => {
    await withTempProject(async (_user, project, _obs, token) => {
      const res = await createInviteLink(token, project.id, 5);
      expect(res.status).toBe(400);
    });
  });

  test("only the owner can manage invite links", async () => {
    await withTempProject(async (_user, project, _obs, token) => {
      // unauthenticated
      const unauthRes = await createInviteLink("", project.id);
      expect(unauthRes.status).toBe(401);

      // collaborator (non-owner)
      const linkRes = await createInviteLink(token, project.id);
      const urlToken = await inviteTokenFromResponse(linkRes);
      await withTempUser(async (_user2, token2) => {
        const acceptRes = await acceptInvitation(urlToken, token2);
        expect(acceptRes.status).toBe(201);

        const collaboratorsRes = await getCollaborators(token, project.id);
        const json = await collaboratorsRes.json();
        const requestId = json.pendingRequests[0].id;

        // collaborator cannot create links nor handle requests
        const createRes = await createInviteLink(token2, project.id);
        expect(createRes.status).toBe(403);
        const confirmRes = await confirmAccessRequest(
          token2,
          project.id,
          requestId,
        );
        expect(confirmRes.status).toBe(403);
        const rejectRes = await rejectAccessRequest(
          token2,
          project.id,
          requestId,
        );
        expect(rejectRes.status).toBe(403);
      });
    });
  });

  test("owner can see active link state", async () => {
    await withTempProject(async (_user, project, _obs, token) => {
      const beforeRes = await getInviteLink(token, project.id);
      const before = await beforeRes.json();
      expect(beforeRes.status).toBe(200);
      expect(before.active).toBe(false);

      await createInviteLink(token, project.id, 7);

      const afterRes = await getInviteLink(token, project.id);
      const after = await afterRes.json();
      expect(after.active).toBe(true);
      expect(after.expiresAt).toBeTruthy();

      const revokeRes = await revokeInviteLink(token, project.id);
      expect(revokeRes.status).toBe(200);

      const revokedRes = await getInviteLink(token, project.id);
      const revoked = await revokedRes.json();
      expect(revoked.active).toBe(false);
    });
  });

  test("revoked and expired links cannot be used", async () => {
    await withTempProject(async (_user, project, _obs, token) => {
      // revoked
      const linkRes = await createInviteLink(token, project.id);
      const urlToken = await inviteTokenFromResponse(linkRes);
      await revokeInviteLink(token, project.id);
      const revokedInvitation = await getInvitation(urlToken);
      expect(revokedInvitation.status).toBe(404);

      // expired (simulated by moving the expiry date into the past)
      const linkRes2 = await createInviteLink(token, project.id);
      const urlToken2 = await inviteTokenFromResponse(linkRes2);
      await db
        .update(projectInviteLinks)
        .set({ expiresAt: daysInFuture(-1) })
        .where(eq(projectInviteLinks.projectId, project.id));
      const expiredInvitation = await getInvitation(urlToken2);
      expect(expiredInvitation.status).toBe(404);

      await withTempUser(async (_user2, token2) => {
        const acceptRes = await acceptInvitation(urlToken2, token2);
        expect(acceptRes.status).toBe(404);
      });
    });
  });

  test("unauthenticated users learn nothing about the project", async () => {
    await withTempProject(async (_user, project, _obs, token) => {
      const linkRes = await createInviteLink(token, project.id);
      const urlToken = await inviteTokenFromResponse(linkRes);

      const res = await getInvitation(urlToken);
      expect(res.status).toBe(200);
      const json = await res.json();
      expect(json.valid).toBe(true);
      expect(json.authenticated).toBe(false);
      expect(json.projectName).toBeUndefined();
    });
  });

  test("users can request access and owner can confirm", async () => {
    await withTempProject(async (user, project, _obs, token) => {
      const linkRes = await createInviteLink(token, project.id);
      const urlToken = await inviteTokenFromResponse(linkRes);

      await withTempUser(async (_user2, token2) => {
        // authenticated users see the project name
        const invitationRes = await getInvitation(urlToken, token2);
        const invitation = await invitationRes.json();
        expect(invitationRes.status).toBe(200);
        expect(invitation.authenticated).toBe(true);
        expect(invitation.projectName).toBe(project.name);
        expect(invitation.alreadyMember).toBe(false);

        // request access
        const acceptRes = await acceptInvitation(urlToken, token2);
        expect(acceptRes.status).toBe(201);

        // repeated requests are idempotent
        const accept2Res = await acceptInvitation(urlToken, token2);
        expect(accept2Res.status).toBe(200);
        const accept2Json = await accept2Res.json();
        expect(accept2Json.alreadyRequested).toBe(true);

        // owner sees a single pending request
        const collaboratorsRes = await getCollaborators(token, project.id);
        const collaboratorsJson = await collaboratorsRes.json();
        expect(collaboratorsJson.pendingRequests.length).toBe(1);

        // owner confirms
        const confirmRes = await confirmAccessRequest(
          token,
          project.id,
          collaboratorsJson.pendingRequests[0].id,
        );
        expect(confirmRes.status).toBe(200);

        // user now has access and pending requests are empty
        const meRes = await getMe(token2);
        const me = await meRes.json();
        expect(me.projectAccess.length).toBe(1);
        expect(me.projectAccess[0].project.id).toBe(project.id);

        const collaboratorsRes2 = await getCollaborators(token, project.id);
        const collaboratorsJson2 = await collaboratorsRes2.json();
        expect(collaboratorsJson2.pendingRequests.length).toBe(0);

        // accepting again as a member is rejected
        const accept3Res = await acceptInvitation(urlToken, token2);
        expect(accept3Res.status).toBe(409);
      });
    });
  });

  test("invitation states reflect membership and pending requests", async () => {
    await withTempProject(async (_user, project, _obs, token) => {
      const linkRes = await createInviteLink(token, project.id);
      const urlToken = await inviteTokenFromResponse(linkRes);

      await withTempUser(async (_user2, token2) => {
        const beforeRes = await getInvitation(urlToken, token2);
        const before = await beforeRes.json();
        expect(before.alreadyMember).toBe(false);
        expect(before.alreadyRequested).toBe(false);

        const acceptRes = await acceptInvitation(urlToken, token2);
        expect(acceptRes.status).toBe(201);

        const requestedRes = await getInvitation(urlToken, token2);
        const requested = await requestedRes.json();
        expect(requested.alreadyMember).toBe(false);
        expect(requested.alreadyRequested).toBe(true);

        const collaboratorsRes = await getCollaborators(token, project.id);
        const collaboratorsJson = await collaboratorsRes.json();
        const confirmRes = await confirmAccessRequest(
          token,
          project.id,
          collaboratorsJson.pendingRequests[0].id,
        );
        expect(confirmRes.status).toBe(200);

        const memberRes = await getInvitation(urlToken, token2);
        const member = await memberRes.json();
        expect(member.alreadyMember).toBe(true);
      });
    });
  });

  test("owner can reject access requests", async () => {
    await withTempProject(async (_user, project, _obs, token) => {
      const linkRes = await createInviteLink(token, project.id);
      const urlToken = await inviteTokenFromResponse(linkRes);

      await withTempUser(async (_user2, token2) => {
        const acceptRes = await acceptInvitation(urlToken, token2);
        expect(acceptRes.status).toBe(201);

        const collaboratorsRes = await getCollaborators(token, project.id);
        const collaboratorsJson = await collaboratorsRes.json();
        expect(collaboratorsJson.pendingRequests.length).toBe(1);

        const rejectRes = await rejectAccessRequest(
          token,
          project.id,
          collaboratorsJson.pendingRequests[0].id,
        );
        expect(rejectRes.status).toBe(200);

        // user did not get access
        const meRes = await getMe(token2);
        const me = await meRes.json();
        expect(me.projectAccess.length).toBe(0);
      });
    });
  });

  test("collaborator limit is enforced at confirmation", async () => {
    await withTempUser(async (_user, token) => {
      const res = await createProject(token, testProject);
      const json = await res.json();
      const projectId: number = json["id"];

      // shrink the limit to a single collaborator
      await db
        .update(projects)
        .set({ maximumAllowedCollaborators: 1 })
        .where(eq(projects.id, projectId));

      const linkRes = await createInviteLink(token, projectId);
      const urlToken = await inviteTokenFromResponse(linkRes);

      // first user fits within the limit
      await withTempUser(async (_u1, token1) => {
        const acceptRes = await acceptInvitation(urlToken, token1);
        expect(acceptRes.status).toBe(201);
        const collaboratorsRes = await getCollaborators(token, projectId);
        const collaboratorsJson = await collaboratorsRes.json();
        const confirmRes = await confirmAccessRequest(
          token,
          projectId,
          collaboratorsJson.pendingRequests[0].id,
        );
        expect(confirmRes.status).toBe(200);
      });

      // second user's request cannot be confirmed
      await withTempUser(async (_u2, token2) => {
        const acceptRes = await acceptInvitation(urlToken, token2);
        expect(acceptRes.status).toBe(201);
        const collaboratorsRes = await getCollaborators(token, projectId);
        const collaboratorsJson = await collaboratorsRes.json();
        const confirmRes = await confirmAccessRequest(
          token,
          projectId,
          collaboratorsJson.pendingRequests[0].id,
        );
        expect(confirmRes.status).toBe(409);

        // the request is still pending and the user has no access
        const meRes = await getMe(token2);
        const me = await meRes.json();
        expect(me.projectAccess.length).toBe(0);
      });
    });
  });
});
