import fs from "fs/promises";
import path from "path";

export type StorageBucket = "masters" | "public";

function getStorageRoot(): string {
  return (
    process.env.LOCAL_STORAGE_DIR ||
    path.join(process.cwd(), ".data", "storage")
  );
}

function resolveSafePath(bucket: StorageBucket, key: string): string {
  const cleaned = key.replace(/^\/+/, "").replace(/\\/g, "/");
  if (!cleaned || cleaned.includes("..")) {
    throw new Error(`Invalid storage key: ${key}`);
  }
  const baseDir = path.resolve(getStorageRoot(), bucket);
  const fullPath = path.resolve(baseDir, cleaned);
  if (!fullPath.startsWith(baseDir + path.sep) && fullPath !== baseDir) {
    throw new Error(`Path traversal rejected for key: ${key}`);
  }
  return fullPath;
}

export async function putObject(
  bucket: StorageBucket,
  key: string,
  buffer: Buffer
): Promise<string> {
  const fullPath = resolveSafePath(bucket, key);
  await fs.mkdir(path.dirname(fullPath), { recursive: true });
  await fs.writeFile(fullPath, buffer);
  return key;
}

export async function getObject(
  bucket: StorageBucket,
  key: string
): Promise<Buffer | null> {
  try {
    const fullPath = resolveSafePath(bucket, key);
    return await fs.readFile(fullPath);
  } catch (err: unknown) {
    if (
      typeof err === "object" &&
      err !== null &&
      "code" in err &&
      (err as { code?: string }).code === "ENOENT"
    ) {
      return null;
    }
    throw err;
  }
}

export function getPublicPreviewUrl(previewStorageKey: string): string {
  const r2Base = process.env.R2_PUBLIC_BASE_URL?.trim();
  if (process.env.STORAGE_MODE === "r2" && r2Base) {
    return `${r2Base.replace(/\/+$/, "")}/${previewStorageKey.replace(/^\/+/, "")}`;
  }
  return `/api/media/${previewStorageKey.replace(/^\/+/, "")}`;
}
