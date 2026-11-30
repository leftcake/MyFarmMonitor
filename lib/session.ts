import { createHmac, timingSafeEqual } from 'node:crypto';

const secret = process.env.SESSION_SECRET || 'development-only-change-me';
const encode = (value: string) => Buffer.from(value).toString('base64url');
export function createSession(steamId: string) {
  const payload = encode(JSON.stringify({ steamId, exp: Date.now() + 1000 * 60 * 60 * 24 * 30 }));
  const signature = createHmac('sha256', secret).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}
export function readSession(token?: string) {
  if (!token) return null;
  const [payload, signature] = token.split('.');
  if (!payload || !signature) return null;
  const expected = createHmac('sha256', secret).update(payload).digest('base64url');
  if (signature.length !== expected.length || !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;
  const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { steamId: string; exp: number };
  return data.exp > Date.now() ? data : null;
}
