import * as fs from "node:fs";
import * as zlib from "node:zlib";
import { expect } from "vitest";
import { fetch as _fetch } from "@nuxt/test-utils";
import { solveChallenge } from "altcha-lib";
import { deriveKey } from "altcha-lib/algorithms/sha";
import { daysInFuture } from "../../shared/utils/datetime";
import { db as _db } from "../../server/utils/drizzle";
import {
  projectAccessRequests,
  projectInviteLinks,
  projects,
  dynamicProjectFields,
  fileUploads,
  imageUploads,
  users,
  tags,
  observationTags,
  observations,
  projectAccesses,
  projectExports,
  projectFields,
  resetPasswordToken,
} from "../../server/drizzle/schema";

export const db = _db;

const contentTypeJson = {
  "Content-Type": "application/json",
};

const authHeader = (token: string): HeadersInit => ({
  Authorization: `Bearer ${token}`,
});

const testBaseUrl = "";
console.log("> using test base url:", testBaseUrl);

export async function login(json: any): Promise<Response> {
  const res = await _fetch(`${testBaseUrl}/api/auth`, {
    method: "POST",
    body: JSON.stringify(json),
    headers: {
      ...contentTypeJson,
    },
  });
  return res;
}

// solves an altcha captcha challenge the same way the browser widget does,
// so tests can sign up against the captcha-protected endpoint
export async function getCaptchaPayload(): Promise<string> {
  const res = await _fetch(`${testBaseUrl}/api/captcha/challenge`);
  const challenge = await res.json();
  const solution = await solveChallenge({ challenge, deriveKey });
  if (!solution) {
    throw new Error("Could not solve the captcha challenge in test setup");
  }
  return btoa(JSON.stringify({ challenge, solution }));
}

export async function signup(json: any): Promise<Response> {
  const captcha = await getCaptchaPayload();
  const res = await _fetch(`${testBaseUrl}/api/user`, {
    method: "POST",
    body: JSON.stringify({ ...json, captcha }),
    headers: {
      ...contentTypeJson,
    },
  });
  // console.log("SIGNUP RES IS::::::", res);
  return res;
}

export async function requestResetPasswordEmail(
  email: string,
): Promise<Response> {
  const res = await _fetch(`${testBaseUrl}/api/reset-password/request`, {
    method: "POST",
    body: JSON.stringify({ email }),
    headers: {
      ...contentTypeJson,
    },
  });
  return res;
}

export async function resetPassword(
  token: string,
  newPassword: string,
): Promise<Response> {
  const res = await _fetch(`${testBaseUrl}/api/reset-password/reset`, {
    method: "POST",
    body: JSON.stringify({ token, password: newPassword }),
    headers: {
      ...contentTypeJson,
    },
  });
  return res;
}

export async function patchField(
  token: string,
  projectId: string | number,
  fieldId: string | number,
  json: any,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/fields/${fieldId}`,
    {
      method: "PATCH",
      body: JSON.stringify(json),
      headers: {
        ...contentTypeJson,
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function createField(
  token: string,
  projectId: string | number,
  json: any,
): Promise<Response> {
  const res = await _fetch(`${testBaseUrl}/api/projects/${projectId}/fields`, {
    method: "POST",
    body: JSON.stringify(json),
    headers: {
      ...contentTypeJson,
      ...authHeader(token),
    },
  });
  return res;
}

export async function deleteField(
  token: string,
  projectId: string | number,
  fieldId: string | number,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/fields/${fieldId}`,
    {
      method: "DELETE",
      headers: {
        ...contentTypeJson,
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function moveField(
  token: string,
  projectId: string | number,
  fieldId: string | number,
  json: any,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/fields/${fieldId}/move`,
    {
      method: "PATCH",
      body: JSON.stringify(json),
      headers: {
        ...contentTypeJson,
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function removeCollaborator(
  token: string,
  projectId: string | number,
  userId: string | number,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/collaborators/${userId}`,
    {
      method: "DELETE",
      headers: {
        ...contentTypeJson,
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function getProject(
  token: string,
  id: string | number,
): Promise<Response> {
  const headers: HeadersInit = token ? authHeader(token) : {};
  const res = await _fetch(`${testBaseUrl}/api/projects/` + id, {
    method: "GET",
    headers,
  });
  return res;
}

export async function createProject(
  token: string,
  json: any,
): Promise<Response> {
  const res = await _fetch(`${testBaseUrl}/api/projects`, {
    method: "POST",
    body: JSON.stringify(json),
    headers: {
      ...contentTypeJson,
      ...authHeader(token),
    },
  });
  return res;
}

export async function patchProject(
  token: string,
  projectId: number,
  json: any,
): Promise<Response> {
  const res = await _fetch(`${testBaseUrl}/api/projects/` + projectId, {
    method: "PATCH",
    body: JSON.stringify(json),
    headers: {
      ...contentTypeJson,
      ...authHeader(token),
    },
  });
  return res;
}

export async function duplicateProject(
  token: string,
  projectId: number,
  json: any,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/duplicate`,
    {
      method: "POST",
      body: JSON.stringify(json),
      headers: {
        ...contentTypeJson,
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function deleteProject(
  token: string,
  projectId: number | string,
): Promise<Response> {
  const res = await _fetch(`${testBaseUrl}/api/projects/${projectId}`, {
    method: "DELETE",
    headers: {
      ...authHeader(token),
    },
  });
  return res;
}

export async function createObservation(
  token: string,
  projectId: string | number,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/observations`,
    {
      method: "POST",
      headers: {
        ...contentTypeJson,
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function countExportedObservations(
  token: string,
  projectId: string | number,
  query: Record<string, any>,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/observations/count?${new URLSearchParams(query)}`,
    {
      method: "GET",
      headers: {
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function createDynamicField(
  token: string,
  projectId: string | number,
  json: any,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/dynamic-fields`,
    {
      method: "POST",
      body: JSON.stringify(json),
      headers: {
        ...contentTypeJson,
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function patchObservation(
  token: string,
  projectId: string | number,
  observationId: string | number,
  json: any,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/observations/${observationId}`,
    {
      method: "PATCH",
      body: JSON.stringify(json),
      headers: {
        ...contentTypeJson,
        ...authHeader(token),
      },
    },
  );
  return res;
}

export const validTestImage0 = await fs.openAsBlob("./public/cross-bg.png", {
  type: "image/png",
});
export const validTestImage1 = await fs.openAsBlob(
  "./public/test-image-red.png",
  {
    type: "image/png",
  },
);
export const invalidImages = [
  await fs.openAsBlob("./test/run_all.sh", {
    type: "image/png",
  }),
  await fs.openAsBlob("./test/run_all.sh", {
    type: "text/x-shellscript",
  }),
  await fs.openAsBlob("./public/cross-bg.png", {
    type: "text/x-shellscript",
  }),
].map((buf) => new File([buf], "test.png", { type: buf.type }));

export async function uploadImageToObservation(
  token: string,
  projectId: number,
  obsId: number,
  fieldId: number,
  imageFile: Blob | File,
  imageUploadId?: number,
): Promise<Response> {
  const formData = new FormData();
  formData.append("file", imageFile);
  const replaceParam = imageUploadId ? `&imageUploadId=${imageUploadId}` : "";
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/observations/${obsId}/image-uploads?projectFieldId=${fieldId}${replaceParam}`,
    {
      method: "PUT",
      body: formData,
      headers: authHeader(token),
    },
  );

  return res;
}

export async function getObservationImage(
  token: string,
  projectId: number,
  obsId: number,
  imageUploadId: number,
  fieldId: number,
) {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/observations/${obsId}/image-uploads/${imageUploadId}?projectFieldId=${fieldId}`,
    {
      method: "GET",
      headers: authHeader(token),
    },
  );

  return res;
}

export async function patchCollaborator(
  token: string,
  projectId: string | number,
  collaboratorId: string | number,
  json: any,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/collaborators/${collaboratorId}`,
    {
      method: "PATCH",
      body: JSON.stringify(json),
      headers: {
        ...contentTypeJson,
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function getMe(token: string): Promise<Response> {
  const res = await _fetch(`${testBaseUrl}/api/user`, {
    method: "GET",
    headers: {
      ...authHeader(token),
    },
  });

  return res;
}

export async function getObservations(
  token: string,
  projectId: number | string,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/observations`,
    {
      method: "GET",
      headers: {
        ...authHeader(token),
      },
    },
  );

  return res;
}

export async function getAdjacentObservations(
  token: string,
  projectId: number | string,
  observationId: number | string,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/observations/${observationId}/adjacent`,
    {
      method: "GET",
      headers: {
        ...authHeader(token),
      },
    },
  );

  return res;
}

export async function deleteUser(token: string, body: any): Promise<Response> {
  const res = await _fetch(`${testBaseUrl}/api/user`, {
    method: "DELETE",
    body: JSON.stringify(body),
    headers: {
      ...authHeader(token),
      ...contentTypeJson,
    },
  });

  return res;
}

export async function deleteObservation(
  token: string,
  projectId: number,
  obsId: number,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/observations/${obsId}`,
    {
      method: "DELETE",
      headers: {
        ...authHeader(token),
      },
    },
  );

  return res;
}

export async function openProjectPage(token: string, projectId: number) {
  const res = await _fetch(`${testBaseUrl}/projects/${projectId}`, {
    headers: {
      ...authHeader(token),
    },
    redirect: "manual",
  });
  return res;
}

export async function openLoginPage(): Promise<Response> {
  const res = await _fetch(`${testBaseUrl}/login`);
  return res;
}

export async function openSignUpPage(): Promise<Response> {
  const res = await _fetch(`${testBaseUrl}/user/new`);
  return res;
}

export async function openIndexPage(): Promise<Response> {
  const res = await _fetch(`${testBaseUrl}/`, { redirect: "manual" });
  return res;
}

export async function expectRedirect(res: Response, to: string): Promise<void> {
  expect(res?.status).toBe(302);
  expect(res?.headers.get("location")).toEqual(to);
}

export async function createTag(token: string, projectId: number, body: any) {
  const res = await _fetch(`${testBaseUrl}/api/projects/${projectId}/tags/`, {
    method: "POST",
    body: JSON.stringify(body),
    headers: {
      ...contentTypeJson,
      ...authHeader(token),
    },
  });
  return res;
}

export async function getTagsInProject(token: string, projectId: number) {
  const res = await _fetch(`${testBaseUrl}/api/projects/${projectId}/tags/`, {
    method: "GET",
    headers: {
      ...contentTypeJson,
      ...authHeader(token),
    },
  });
  return res;
}

export async function updateUserProfile(token: string, body: any) {
  const res = await _fetch(`${testBaseUrl}/api/user`, {
    method: "PUT",
    headers: {
      ...contentTypeJson,
      ...authHeader(token),
    },
    body: JSON.stringify(body),
  });
  return res;
}

export async function deleteTag(
  token: string,
  tagId: number,
  projectId: number,
) {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/tags/${tagId}`,
    {
      method: "DELETE",
      headers: {
        ...contentTypeJson,
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function createInviteLink(
  token: string,
  projectId: number,
  expiresInDays: number = 7,
) {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/invite-link`,
    {
      method: "POST",
      body: JSON.stringify({ expiresInDays }),
      headers: {
        ...contentTypeJson,
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function getInviteLink(token: string, projectId: number) {
  return _fetch(`${testBaseUrl}/api/projects/${projectId}/invite-link`, {
    method: "GET",
    headers: {
      ...authHeader(token),
    },
  });
}

export async function revokeInviteLink(token: string, projectId: number) {
  return _fetch(`${testBaseUrl}/api/projects/${projectId}/invite-link`, {
    method: "DELETE",
    headers: {
      ...authHeader(token),
    },
  });
}

export async function getInvitation(urlToken: string, token?: string) {
  const headers = token ? authHeader(token) : {};
  return _fetch(`${testBaseUrl}/api/invitations/${encodeURIComponent(urlToken)}`, {
    method: "GET",
    headers,
  });
}

export async function acceptInvitation(urlToken: string, token: string) {
  return _fetch(
    `${testBaseUrl}/api/invitations/${encodeURIComponent(urlToken)}/accept`,
    {
      method: "POST",
      headers: {
        ...authHeader(token),
      },
    },
  );
}

export async function confirmAccessRequest(
  token: string,
  projectId: number,
  requestId: number,
) {
  return _fetch(
    `${testBaseUrl}/api/projects/${projectId}/access-requests/${requestId}`,
    {
      method: "POST",
      headers: {
        ...authHeader(token),
      },
    },
  );
}

export async function rejectAccessRequest(
  token: string,
  projectId: number,
  requestId: number,
) {
  return _fetch(
    `${testBaseUrl}/api/projects/${projectId}/access-requests/${requestId}`,
    {
      method: "DELETE",
      headers: {
        ...authHeader(token),
      },
    },
  );
}

export async function inviteTokenFromResponse(res: Response): Promise<string> {
  const json = await res.json();
  return json.token;
}

// lets an already signed-up user request access via an invite link
// and makes the owner confirm the request
export async function addCollaboratorToProject(
  ownerToken: string,
  projectId: number,
  collaboratorToken: string,
): Promise<{ userId: number }> {
  const linkRes = await createInviteLink(ownerToken, projectId);
  expect(linkRes.status).toBe(201);
  const urlToken = await inviteTokenFromResponse(linkRes);

  const acceptRes = await acceptInvitation(urlToken, collaboratorToken);
  expect(acceptRes.status).toBe(201);

  const userRes = await getMe(collaboratorToken);
  expect(userRes.status).toBe(200);
  const user = await userRes.json();

  const collaboratorsRes = await getCollaborators(ownerToken, projectId);
  expect(collaboratorsRes.status).toBe(200);
  const collaboratorsJson = await collaboratorsRes.json();
  const request = (collaboratorsJson.pendingRequests || []).find(
    (r: PendingAccessRequest) => r.userId === user.id,
  );
  expect(request).toBeTruthy();

  const confirmRes = await confirmAccessRequest(
    ownerToken,
    projectId,
    request.id,
  );
  expect(confirmRes.status).toBe(200);

  return { userId: user.id };
}

// signs up a fresh user, lets them request access via an invite link
// and makes the owner confirm the request
export async function createCollaboratorViaInviteLink(
  ownerToken: string,
  projectId: number,
): Promise<{ userId: number; token: string }> {
  const signupRes = await signup({
    name: freshName(),
    email: freshEmail(),
    password: defaultPassword,
  });
  expect(signupRes.status).toBe(201);
  const signupJson = await signupRes.json();

  const { userId } = await addCollaboratorToProject(
    ownerToken,
    projectId,
    signupJson.token,
  );

  return { userId, token: signupJson.token };
}

export async function exportProject(
  token: string,
  projectId: number,
  query: any,
) {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/exports?${new URLSearchParams(query)}`,
    {
      method: "POST",
      body: JSON.stringify({}),
      headers: {
        ...contentTypeJson,
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function getExports(
  token: string,
  projectId: number | string,
  take = 20,
  skip = 0,
): Promise<Response> {
  const q = new URLSearchParams({
    take: take.toString(),
    skip: skip.toString(),
  });
  const url = `${testBaseUrl}/api/projects/${projectId}/exports?${q}`;
  const res = await _fetch(url, {
    method: "GET",
    headers: {
      ...authHeader(token),
    },
  });
  return res;
}

export async function downloadExport(
  token: string,
  projectId: number | string,
  exportId: number | string,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/exports/${exportId}/download`,
    {
      method: "GET",
      headers: {
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function getExport(
  token: string,
  projectId: number | string,
  exportId: number | string,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/exports/${exportId}`,
    {
      method: "GET",
      headers: {
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function deleteExport(
  token: string,
  projectId: number | string,
  exportId: number | string,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/exports/${exportId}`,
    {
      method: "DELETE",
      headers: {
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function reorderFields(
  token: string,
  projectId: number | string,
  fieldIndexes: { id: number; index: number }[],
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/fields/reorder`,
    {
      method: "PATCH",
      body: JSON.stringify({ fieldIndexes }),
      headers: {
        ...contentTypeJson,
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function getCollaborators(
  token: string,
  projectId: number | string,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/collaborators`,
    {
      method: "GET",
      headers: {
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function getDynamicFields(
  token: string,
  projectId: number | string,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/dynamic-fields`,
    {
      method: "GET",
      headers: {
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function getTagUsageCount(
  token: string,
  projectId: number | string,
  tagId: number | string,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/tags/${tagId}/count-connected-observations`,
    {
      method: "GET",
      headers: {
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function uploadFileToObservation(
  token: string,
  projectId: number,
  obsId: number,
  file: Blob | File,
): Promise<Response> {
  const formData = new FormData();
  formData.append("file", file);
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/observations/${obsId}/upload`,
    {
      method: "POST",
      body: formData,
      headers: authHeader(token),
    },
  );
  return res;
}

export async function getObservationFile(
  token: string,
  projectId: number,
  obsId: number,
  fileId: number,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/observations/${obsId}/upload/${fileId}`,
    {
      method: "GET",
      headers: {
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function deleteObservationFile(
  token: string,
  projectId: number,
  obsId: number,
  fileId: number,
): Promise<Response> {
  const res = await _fetch(
    `${testBaseUrl}/api/projects/${projectId}/observations/${obsId}/upload/${fileId}`,
    {
      method: "DELETE",
      headers: {
        ...authHeader(token),
      },
    },
  );
  return res;
}

export async function tokenAuth(body: any): Promise<Response> {
  const res = await _fetch(`${testBaseUrl}/api/token_auth`, {
    method: "POST",
    body: JSON.stringify(body),
    headers: {
      ...contentTypeJson,
    },
  });
  return res;
}


// reads all entries (name + content) of a zip buffer via its central directory
export function readZipEntries(zip: Buffer): { name: string; data: Buffer }[] {
  // find the end of central directory record (signature 0x06054b50)
  const eocd = zip.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) throw new Error("not a zip file: no end of central directory");
  const entryCount = zip.readUInt16LE(eocd + 10);
  let offset = zip.readUInt32LE(eocd + 16);
  const entries: { name: string; data: Buffer }[] = [];
  for (let i = 0; i < entryCount; i++) {
    // each central directory entry starts with signature 0x02014b50
    if (zip.readUInt32LE(offset) !== 0x02014b50) {
      throw new Error(`invalid central directory entry at offset ${offset}`);
    }
    const method = zip.readUInt16LE(offset + 10);
    const compressedSize = zip.readUInt32LE(offset + 20);
    const nameLength = zip.readUInt16LE(offset + 28);
    const extraLength = zip.readUInt16LE(offset + 30);
    const commentLength = zip.readUInt16LE(offset + 32);
    const localOffset = zip.readUInt32LE(offset + 42);
    const name = zip.toString("utf8", offset + 46, offset + 46 + nameLength);

    // local file header: data starts after its name and extra fields
    if (zip.readUInt32LE(localOffset) !== 0x04034b50) {
      throw new Error(`invalid local file header at offset ${localOffset}`);
    }
    const localNameLength = zip.readUInt16LE(localOffset + 26);
    const localExtraLength = zip.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const raw = zip.subarray(dataStart, dataStart + compressedSize);

    // method 8 is deflate, method 0 is stored
    const data = method === 8 ? zlib.inflateRawSync(raw) : Buffer.from(raw);

    entries.push({ name, data });
    offset += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

export const testProject: NewProjectBody = {
  name: "Temporary test project",
  description:
    "Test project description that is made for testing purposes only, and contains a much longer text value than the project name.",
  fields: [
    {
      label: "Begin timestamp",
      type: "DATETIME",
      required: false,
      index: 1,
    },
    {
      label: "End timestamp",
      type: "DATE",
      required: false,
      index: 2,
    },
    {
      label: "Text field",
      type: "STRING",
      required: true,
      index: 3,
    },
    {
      label: "Integer field",
      type: "INT",
      required: false,
      index: 4,
    },
    {
      label: "Float field",
      type: "FLOAT",
      required: false,
      index: 5,
    },
    {
      label: "Free text and autocomplete",
      type: "AUTOCOMPLETE_ADD",
      required: false,
      index: 6,
      choices: ["a", "b", "c"],
    },
    {
      label: "Multiple choice with free text",
      type: "MULTIPLE_CHOICE_ADD",
      required: false,
      index: 7,
      choices: ["a", "b", "c"],
    },
    {
      label: "Check me",
      type: "BOOLEAN",
      required: true,
      index: 8,
    },
  ],
};

export const testObservations = [
  {
    isDraft: false,
    data: {
      "Date time field": new Date().toISOString(),
      "Text field": "Test text",
    },
  },
  {
    isDraft: false,
    data: {
      "Date time field": daysInFuture(-20).toISOString(),
      "Text field": "Another test text",
    },
  },
  {
    isDraft: false,
    data: {
      "Date time field": daysInFuture(26.8).toISOString(),
      "Text field": "A third test text value",
    },
  },
];

let emailIndex = 0;
export const freshEmail = () => `nfb+test${emailIndex++}@codecollective.dk`;
let nameIndex = 0;
export const freshName = () => `test-name-${nameIndex++}`;
export const defaultPassword = "Password123";

export async function withTempUser(
  callback: (user: CurrentUser, token: string) => Promise<void>,
  email: string | undefined = undefined,
  password: string = defaultPassword,
  name?: string | undefined,
): Promise<void> {
  // if email is not defined, set it to some new unique email
  if (email === undefined) {
    email = freshEmail();
  }
  // if name is not defined, set it to some new name
  if (name === undefined) {
    name = freshName();
  }

  // first, sign up new user
  const signupRes = await signup({
    name,
    email,
    password,
  });

  // ensure signup went well, including the token
  expect(signupRes.status).toBe(201);
  const json = await signupRes.json();
  expect(json).toHaveProperty("token");

  // _fetch the current user, and save user id into variable 'userId'
  const userRes = await getMe(json.token);
  expect(userRes.status).toBe(200);
  const user = (await userRes.json()) as CurrentUser;
  expect(typeof user.id).toBe("number");

  // call the callback function with the new user and a fresh token
  await callback(user, json.token);
}

export async function withTempProject(
  callback: (
    user: CurrentUser,
    project: FullProject,
    observations: FullObservation[],
    token: string,
  ) => Promise<void>,
  email: string | undefined = undefined,
  password: string = defaultPassword,
  name: string | undefined = undefined,
  projectOptions?: Record<string, any>,
  createObservations = true,
): Promise<void> {
  // if email is not defined, set it to some new unique email
  if (email === undefined) {
    email = freshEmail();
  }
  // if name is not defined, set it to some new name
  if (name === undefined) {
    name = freshName();
  }

  // first, sign up new user
  const signupRes = await signup({
    name,
    email,
    password,
  });

  // ensure signup went well, including the token
  expect(signupRes.status).toBe(201);
  const json = await signupRes.json();
  expect(json).toHaveProperty("token");

  // create new project
  const projectRes = await createProject(json.token, {
    ...testProject,
    ...projectOptions,
  });

  // ensure project creation went well
  expect(projectRes.status).toBe(201);
  const projectJson = (await projectRes.json()) as FullProject;
  expect(projectJson.id).toBeTypeOf("number");

  // create all test observations
  let observations = [];
  if (createObservations) {
    for (const testObs of testObservations) {
      const obsRes = await createObservation(json.token, projectJson.id);
      expect(obsRes.status).toBe(201);
      const obs = await obsRes.json();
      expect(obs?.id).toBeTypeOf("number");
      const patchRes = await patchObservation(
        json.token,
        projectJson.id,
        obs.id,
        testObs,
      );
      expect(patchRes.status).toBe(200);
    }

    // get all observations in project and test responses
    const observationRes = await getObservations(json.token, projectJson.id);
    expect(observationRes.status).toBe(200);
    const observationsJson = await observationRes.json();
    expect(observationsJson).toHaveProperty("observations");
    expect(Array.isArray(observationsJson.observations)).toBe(true);
    expect(observationsJson.observations.length).toBe(testObservations.length);
    observations = observationsJson.observations;
  }
  // _fetch the current user, and check the project is available
  const userRes = await getMe(json.token);
  expect(userRes.status).toBe(200);
  const user = await userRes.json();
  expect(typeof user.id).toBe("number");
  expect(Array.isArray(user?.projectAccess)).toBe(true);
  expect(user?.projectAccess?.length).toBe(1);
  const project = user.projectAccess[0].project;
  expect(project.id).toBe(projectJson.id);

  // call the callback function with the new user and a fresh token
  await callback(user, project, observations, json.token);
}

export async function withTempImageProject(
  callback: (
    user: CurrentUser,
    project: FullProject,
    observations: FullObservation[],
    token: string,
  ) => Promise<void>,
) {
  return withTempProject(
    callback,
    undefined,
    defaultPassword,
    undefined,
    {
      fields: testImageProjectFields,
    },
    false,
  );
}

export async function removeStuff() {
  try {
    await db.transaction(async (tx) => {
      await tx.delete(tags);
      await tx.delete(projectAccesses);
      await tx.delete(projectExports);
      await tx.delete(projectAccessRequests);
      await tx.delete(projectInviteLinks);
      await tx.delete(resetPasswordToken);
      await tx.delete(dynamicProjectFields);
      await tx.delete(projectFields);
      await tx.delete(fileUploads);
      await tx.delete(imageUploads);
      await tx.delete(observationTags);
      await tx.delete(observations);
      await tx.delete(projects);
      await tx.delete(users);
    });
    // console.log("deleted all tables in database");
  } catch (e) {
    console.error(e);
    throw e;
  }
}

const testImageProjectFields: NewProjectField[] = [
  {
    index: 0,
    label: "Single image",
    required: true,
    type: "IMAGE_SINGLE",
  },
  {
    index: 1,
    label: "Multiple image",
    required: true,
    type: "IMAGE_MULTIPLE",
  },
];
