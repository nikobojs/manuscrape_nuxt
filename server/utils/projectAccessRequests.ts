import { and, eq } from "drizzle-orm";
import {
  projectAccesses,
  projectAccessRequests,
  users,
} from "../drizzle/schema";

// returns false if a request already existed
export async function createProjectAccessRequest(
  projectId: number,
  userId: number,
) {
  const created = await db
    .insert(projectAccessRequests)
    .values({ projectId, userId })
    .onConflictDoNothing({
      target: [projectAccessRequests.projectId, projectAccessRequests.userId],
    })
    .returning({ id: projectAccessRequests.id });
  return created.length > 0;
}

export async function getProjectAccessRequestsByProjectId(projectId: number) {
  return db
    .select({
      id: projectAccessRequests.id,
      userId: projectAccessRequests.userId,
      createdAt: projectAccessRequests.createdAt,
      user_name: users.name,
    })
    .from(projectAccessRequests)
    .leftJoin(users, eq(projectAccessRequests.userId, users.id))
    .where(eq(projectAccessRequests.projectId, projectId));
}

export async function getProjectAccessRequest(id: number, projectId: number) {
  const request = await db.query.projectAccessRequests.findFirst({
    where: and(
      eq(projectAccessRequests.id, id),
      eq(projectAccessRequests.projectId, projectId),
    ),
    columns: {
      id: true,
      projectId: true,
      userId: true,
      createdAt: true,
    },
  });
  return request ?? null;
}

export async function countCollaboratorsInProject(projectId: number) {
  const collaborators = await db.query.projectAccesses.findMany({
    where: and(
      eq(projectAccesses.projectId, projectId),
      eq(projectAccesses.role, "INVITED"),
    ),
    columns: { userId: true },
  });
  return collaborators.length;
}

export function deleteProjectAccessRequest(id: number, projectId: number) {
  return db
    .delete(projectAccessRequests)
    .where(
      and(
        eq(projectAccessRequests.id, id),
        eq(projectAccessRequests.projectId, projectId),
      ),
    );
}
