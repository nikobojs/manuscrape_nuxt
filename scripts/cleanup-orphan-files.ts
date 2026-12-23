/**
 * One-off cleanup: removes files from storage that are no longer referenced
 * by any database row (image uploads, file uploads and project exports).
 * These are remnants of deletions that happened before file cleanup was
 * fixed in deleteProjectsByIds and the field-deletion endpoint.
 *
 * Usage:
 *   npx tsx scripts/cleanup-orphan-files.ts           # dry-run (default)
 *   npx tsx scripts/cleanup-orphan-files.ts --apply  # delete files
 */
import { readdir, rm } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import {
  S3Client,
  ListObjectsV2Command,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { db } from "../server/utils/drizzle";
import {
  fileUploads,
  imageUploads,
  projectExports,
} from "../server/drizzle/schema";

const apply = process.argv.includes("--apply");

// only storage entries under these prefixes belong to this application
const knownPrefixes = ["observations/", "projects/"];

const s3Env = !!(
  process.env.S3_ACCESS_KEY &&
  process.env.S3_SECRET_ACCESS_KEY &&
  process.env.S3_ENDPOINT &&
  process.env.S3_BUCKET_NAME &&
  process.env.S3_REGION
);

const uploadPath = process.env.FILE_UPLOAD_PATH || "";

if (!s3Env && !uploadPath) {
  throw new Error(
    "Storage is not configured: set either S3_* or FILE_UPLOAD_PATH env vars",
  );
}

function createS3Client() {
  return new S3Client({
    region: process.env.S3_REGION!,
    credentials: {
      accessKeyId: process.env.S3_ACCESS_KEY!,
      secretAccessKey: process.env.S3_SECRET_ACCESS_KEY!,
    },
    endpoint: process.env.S3_ENDPOINT!,
    forcePathStyle: true,
  });
}

/** All file paths currently referenced by database rows */
async function getReferencedKeys(): Promise<Set<string>> {
  const [files, images, exports] = await Promise.all([
    db.select({ filePath: fileUploads.filePath }).from(fileUploads),
    db.select({ filePath: imageUploads.filePath }).from(imageUploads),
    db.select({ filePath: projectExports.filePath }).from(projectExports),
  ]);
  return new Set([...files, ...images, ...exports].map((row) => row.filePath));
}

/** Recursively list all file keys (relative, forward-slash separated) */
async function listFilesystemKeys(root: string): Promise<string[]> {
  const keys: string[] = [];
  const walk = async (dir: string) => {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else {
        keys.push(relative(root, fullPath).split(sep).join("/"));
      }
    }
  };
  await walk(root);
  return keys;
}

/** List all object keys in the configured S3 bucket */
async function listS3Keys(): Promise<string[]> {
  const s3 = createS3Client();
  const keys: string[] = [];
  let continuationToken: string | undefined;
  do {
    const res = await s3.send(
      new ListObjectsV2Command({
        Bucket: process.env.S3_BUCKET_NAME!,
        ContinuationToken: continuationToken,
      }),
    );
    for (const obj of res.Contents ?? []) {
      if (obj.Key) keys.push(obj.Key);
    }
    continuationToken = res.NextContinuationToken;
  } while (continuationToken);
  return keys;
}

async function deleteOrphan(key: string): Promise<void> {
  if (s3Env) {
    const s3 = createS3Client();
    await s3.send(
      new DeleteObjectCommand({
        Bucket: process.env.S3_BUCKET_NAME!,
        Key: key,
      }),
    );
  } else {
    await rm(join(uploadPath, key));
  }
}

async function main() {
  const referencedKeys = await getReferencedKeys();
  console.log(`Database references ${referencedKeys.size} file(s) in storage.`);

  const storageKeys = s3Env
    ? await listS3Keys()
    : await listFilesystemKeys(uploadPath);
  console.log(
    `Storage (${s3Env ? "s3" : "file system"}) contains ${storageKeys.length} file(s).`,
  );

  const orphans = storageKeys.filter(
    (key) =>
      knownPrefixes.some((prefix) => key.startsWith(prefix)) &&
      !referencedKeys.has(key),
  );
  if (orphans.length === 0) {
    console.log("No orphaned files found.");
    return;
  }

  for (const key of orphans) {
    console.log(`${apply ? "deleting" : "would delete"} orphan: ${key}`);
  }

  if (!apply) {
    console.log(
      `\nDry-run: ${orphans.length} orphaned file(s) would be deleted. Re-run with --apply to delete them.`,
    );
    return;
  }

  for (const key of orphans) {
    await deleteOrphan(key);
  }
  console.log(`\nDeleted ${orphans.length} orphaned file(s).`);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
