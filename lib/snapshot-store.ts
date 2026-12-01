import type { ParsedFarmSave } from './farm-together-parser';
import { prisma } from './prisma';

export type SavedFarmSnapshot = {
  farmId: string;
  sourceFile: string;
  receivedAt: string;
  data: ParsedFarmSave;
};

export async function saveFarmSnapshot(steamId: string, snapshot: SavedFarmSnapshot) {
  await prisma.user.upsert({ where: { steamId }, update: {}, create: { id: steamId, steamId } });
  const saved = await prisma.farmSnapshot.upsert({
    where: { userId_farmId: { userId: steamId, farmId: snapshot.farmId } },
    update: { sourceFile: snapshot.sourceFile, savedAt: snapshot.data.saveDate ? new Date(snapshot.data.saveDate) : null, receivedAt: new Date(snapshot.receivedAt), data: snapshot.data as object },
    create: { userId: steamId, farmId: snapshot.farmId, sourceFile: snapshot.sourceFile, savedAt: snapshot.data.saveDate ? new Date(snapshot.data.saveDate) : null, receivedAt: new Date(snapshot.receivedAt), data: snapshot.data as object },
  });
  return { ...snapshot, receivedAt: saved.receivedAt.toISOString() };
}

export async function listFarmSnapshots(steamId: string): Promise<SavedFarmSnapshot[]> {
  const rows = await prisma.farmSnapshot.findMany({ where: { userId: steamId }, orderBy: { receivedAt: 'desc' } });
  return rows.map(row => ({ farmId: row.farmId, sourceFile: row.sourceFile, receivedAt: row.receivedAt.toISOString(), data: row.data as unknown as ParsedFarmSave }));
}
