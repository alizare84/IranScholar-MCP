import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { CollectionItem, ScholarRecord } from "../types.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PATH = path.resolve(__dirname, "../../data/collection.json");
let pendingWrite = Promise.resolve();

function collectionPath(): string {
  return process.env.IRANSCHOLAR_COLLECTION_PATH?.trim() || DEFAULT_PATH;
}

async function readAll(file: string): Promise<CollectionItem[]> {
  try {
    const raw = await readFile(file, "utf8");
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      throw new Error(`Expected an array in collection file: ${file}`);
    }
    return parsed as CollectionItem[];
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOENT") return [];
    throw err;
  }
}

async function writeAll(file: string, items: CollectionItem[]): Promise<void> {
  await mkdir(path.dirname(file), { recursive: true });
  const temporary = `${file}.${randomUUID()}.tmp`;
  try {
    await writeFile(temporary, JSON.stringify(items, null, 2), { mode: 0o600 });
    await rename(temporary, file);
  } finally {
    await rm(temporary, { force: true });
  }
}

export async function saveCollectionItem(
  record: ScholarRecord,
  note?: string,
): Promise<CollectionItem> {
  const file = collectionPath();
  const saved = pendingWrite.then(async () => {
    const items = await readAll(file);
    const existingIdx = items.findIndex(
      (it) => it.record.source === record.source && it.record.id === record.id,
    );
    const item: CollectionItem = {
      savedAt: new Date().toISOString(),
      note,
      record,
    };
    if (existingIdx >= 0) items[existingIdx] = item;
    else items.push(item);
    await writeAll(file, items);
    return item;
  });
  pendingWrite = saved.then(() => undefined, () => undefined);
  return saved;
}

export async function listCollection(): Promise<{
  path: string;
  count: number;
  items: CollectionItem[];
}> {
  const file = collectionPath();
  await pendingWrite;
  const items = await readAll(file);
  return { path: file, count: items.length, items };
}
