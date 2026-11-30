import { createHash, randomUUID } from 'node:crypto';
import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ParsedFarmSave } from './farm-together-parser';

export type SavedFarmSnapshot = {
  farmId: string;
  sourceFile: string;
  receivedAt: string;
  data: ParsedFarmSave;
};

function storageDirectory(steamId: string) {
  const userKey = createHash('sha256').update(steamId).digest('hex');
  return path.join(process.cwd(), '.farm-monitor-data', userKey);
}

function safeFarmId(farmId: string) {
  const safe = farmId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 80);
  if (!safe) throw new Error('Invalid farmId');
  return safe;
}

export async function saveFarmSnapshot(steamId: string, snapshot: SavedFarmSnapshot) {
  const directory = storageDirectory(steamId);
  await mkdir(directory, { recursive: true });
  const target = path.join(directory, `${safeFarmId(snapshot.farmId)}.json`);
  const temporary = `${target}.${randomUUID()}.tmp`;
  await writeFile(temporary, JSON.stringify(snapshot), 'utf8');
  await rename(temporary, target);
  return snapshot;
}

export async function listFarmSnapshots(steamId: string): Promise<SavedFarmSnapshot[]> {
  const directory = storageDirectory(steamId);
  let names: string[];
  try {
    names = await readdir(directory);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
    throw error;
  }

  const snapshots = await Promise.all(names.filter(name => name.endsWith('.json')).map(async name => {
    const content = await readFile(path.join(directory, name), 'utf8');
    return JSON.parse(content) as SavedFarmSnapshot;
  }));
  return snapshots.sort((a, b) => b.receivedAt.localeCompare(a.receivedAt));
}
