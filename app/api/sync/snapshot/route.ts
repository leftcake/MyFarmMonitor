import { NextRequest, NextResponse } from 'next/server';

// The persistence layer will be replaced by Prisma. This endpoint defines the
// contract the Windows agent will use: one parsed, read-only snapshot per farm.
export async function POST(request: NextRequest) {
  const session = request.cookies.get('farm_monitor_session')?.value;
  if (!session) return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  const snapshot = await request.json();
  if (!snapshot?.farmId || !snapshot?.sourceFile) return NextResponse.json({ error: 'farmId and sourceFile are required' }, { status: 400 });
  return NextResponse.json({ accepted: true, status: 'queued', receivedAt: new Date().toISOString(), snapshotId: `snapshot_${Date.now()}` });
}
