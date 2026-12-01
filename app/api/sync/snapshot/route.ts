import { NextRequest, NextResponse } from 'next/server';
import { parseFarmTogetherSave, type ParsedFarmSave } from '../../../../lib/farm-together-parser';
import { readSession } from '../../../../lib/session';
import { listFarmSnapshots, saveFarmSnapshot } from '../../../../lib/snapshot-store';

const MAX_SAVE_BYTES = 20 * 1024 * 1024;

function authenticatedSteamId(request: NextRequest) {
  try {
    const cookie = request.cookies.get('farm_monitor_session')?.value;
    const authorization = request.headers.get('authorization');
    const bearer = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
    return readSession(cookie || bearer)?.steamId ?? null;
  } catch {
    return null;
  }
}

export async function GET(request: NextRequest) {
  const steamId = authenticatedSteamId(request);
  if (!steamId) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

  try {
    const farms = await listFarmSnapshots(steamId);
    return NextResponse.json({ farms });
  } catch {
    return NextResponse.json({ error: 'Unable to read saved farm snapshots' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const steamId = authenticatedSteamId(request);
  if (!steamId) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });

  const contentLength = Number(request.headers.get('content-length') || 0);
  if (contentLength > MAX_SAVE_BYTES) return NextResponse.json({ error: 'File is too large' }, { status: 413 });

  const contentType = request.headers.get('content-type') || '';
  let farmId: string;
  let sourceFile: string;
  let data: ParsedFarmSave;

  try {
    if (contentType.includes('application/json')) {
      const body = await request.json();
      if (!body?.farmId || !body?.sourceFile || !body?.data) {
        return NextResponse.json({ error: 'farmId, sourceFile, and data are required' }, { status: 400 });
      }
      if (!/\.(data|bak)$/i.test(body.sourceFile)) {
        return NextResponse.json({ error: 'Only .data and .bak saves are accepted' }, { status: 400 });
      }
      if (body.data.format !== 'farm-together-gzip-text' || !Array.isArray(body.data.crops)) {
        return NextResponse.json({ error: 'Snapshot data is not a parsed Farm Together save' }, { status: 400 });
      }
      farmId = String(body.farmId);
      sourceFile = String(body.sourceFile);
      data = body.data as ParsedFarmSave;
    } else {
      const fileName = decodeURIComponent(request.headers.get('x-farm-file-name') || '');
      if (!/^[a-zA-Z0-9_. -]+\.(data|bak)$/i.test(fileName)) {
        return NextResponse.json({ error: 'A valid X-Farm-File-Name ending in .data or .bak is required' }, { status: 400 });
      }
      const bytes = new Uint8Array(await request.arrayBuffer());
      if (!bytes.length) return NextResponse.json({ error: 'Save file is empty' }, { status: 400 });
      if (bytes.length > MAX_SAVE_BYTES) return NextResponse.json({ error: 'File is too large' }, { status: 413 });
      farmId = fileName.replace(/\.(data|bak)$/i, '');
      sourceFile = fileName;
      data = parseFarmTogetherSave(bytes);
    }

    const snapshot = await saveFarmSnapshot(steamId, {
      farmId,
      sourceFile,
      // Use the game's SaveDate as the clock baseline. receivedAt is only the
      // server ingestion time; the dashboard must project growth from the save.
      receivedAt: data.saveDate || new Date().toISOString(),
      data,
    });
    return NextResponse.json({ accepted: true, status: 'saved', farmId, receivedAt: snapshot.receivedAt, cropTiles: data.crops.length });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to save farm snapshot' }, { status: 422 });
  }
}
