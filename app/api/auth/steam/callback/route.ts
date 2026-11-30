import { NextRequest, NextResponse } from 'next/server';
import { createSession } from '../../../../../lib/session';

const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export async function GET(request: NextRequest) {
  const incoming = new URL(request.url);
  const claimedId = incoming.searchParams.get('openid.claimed_id');
  if (!claimedId?.startsWith('https://steamcommunity.com/openid/id/')) {
    return NextResponse.redirect(`${appUrl}/?authError=invalid_steam_identity`);
  }

  const verification = new URLSearchParams(incoming.searchParams);
  verification.set('openid.mode', 'check_authentication');
  const response = await fetch('https://steamcommunity.com/openid/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: verification.toString(),
    cache: 'no-store',
  });
  const body = await response.text();
  if (!body.includes('is_valid:true')) {
    return NextResponse.redirect(`${appUrl}/?authError=steam_verification_failed`);
  }

  const steamId = claimedId.split('/').pop();
  const next = NextResponse.redirect(`${appUrl}/settings?login=success`);
  next.cookies.set('farm_monitor_session', createSession(steamId || ''), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  });
  return next;
}
