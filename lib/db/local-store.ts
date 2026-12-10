import fs from "node:fs";
import path from "node:path";
import {
  createInitialSeedData,
  type LocalDatabaseSnapshot,
} from "@/lib/db/seed-data";

const STORE_FILE = path.join(process.cwd(), ".tracecontract-data.json");

let memoryCache: LocalDatabaseSnapshot | null = null;

function readFromDisk(): LocalDatabaseSnapshot {
  if (memoryCache) {
    return memoryCache;
  }

  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = fs.readFileSync(STORE_FILE, "utf-8");
      const parsed = JSON.parse(raw) as LocalDatabaseSnapshot;
      if (
        Array.isArray(parsed.projects) &&
        Array.isArray(parsed.scope_items) &&
        Array.isArray(parsed.scope_alerts)
      ) {
        memoryCache = parsed;
        return memoryCache;
      }
    }
  } catch {
    // Fall through and re-seed cleanly if local JSON is missing or corrupted
  }

  const seeded = createInitialSeedData();
  writeToDisk(seeded);
  return seeded;
}

function writeToDisk(snapshot: LocalDatabaseSnapshot): void {
  memoryCache = snapshot;
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(snapshot, null, 2), "utf-8");
  } catch {
    // Keep in-memory state if filesystem is read-only (e.g., serverless preview)
  }
}

export function getLocalSnapshot(): LocalDatabaseSnapshot {
  return readFromDisk();
}

export function mutateLocalSnapshot<T>(
  mutator: (snapshot: LocalDatabaseSnapshot) => T
): T {
  const snapshot = readFromDisk();
  const result = mutator(snapshot);
  writeToDisk(snapshot);
  return result;
}
