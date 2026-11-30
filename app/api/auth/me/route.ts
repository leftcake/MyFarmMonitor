import { NextRequest, NextResponse } from 'next/server';
import { readSession } from '../../../../lib/session';

export async function GET(request: NextRequest) {
  const session = readSession(request.cookies.get('farm_monitor_session')?.value);
  return session ? NextResponse.json({ user: session }) : NextResponse.json({ user: null }, { status: 401 });
}
