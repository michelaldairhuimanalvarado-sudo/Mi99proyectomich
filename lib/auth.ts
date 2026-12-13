import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import type { Role, User, UserRecord } from './types';
import { getStore } from './store';

export const SESSION_COOKIE = 'mich_luxe_session';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export type SessionPayload = { uid: string; role: Role; exp: number };

function b64url(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

async function getSecret(): Promise<string> {
  const envSecret = process.env.AUTH_SECRET;
  if (envSecret && envSecret.length >= 16) return envSecret;

  const store = await getStore();
  const settings = await store.getSettings();
  if (settings.sessionSecret) return settings.sessionSecret;

  const generated = crypto.randomBytes(32).toString('hex');
  try {
    await store.saveSettings({ sessionSecret: generated });
  } catch {
    /* almacenamiento no disponible: se usa un secreto efímero */
  }
  return generated;
}

export async function signSession(payload: { uid: string; role: Role }): Promise<string> {
  const secret = await getSecret();
  const body: SessionPayload = { ...payload, exp: Date.now() + MAX_AGE_SECONDS * 1000 };
  const data = b64url(JSON.stringify(body));
  const signature = crypto.createHmac('sha256', secret).update(data).digest('base64url');
  return `${data}.${signature}`;
}

export async function verifySession(token: string | undefined | null): Promise<SessionPayload | null> {
  if (!token || !token.includes('.')) return null;
  const [data, signature] = token.split('.');
  if (!data || !signature) return null;
  try {
    const secret = await getSecret();
    const expected = crypto.createHmac('sha256', secret).update(data).digest('base64url');
    const a = Buffer.from(signature);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const payload = JSON.parse(Buffer.from(data, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload?.uid || !payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: MAX_AGE_SECONDS,
    secure: process.env.NODE_ENV === 'production',
  });
}

export async function clearSessionCookie(): Promise<void> {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, '', { httpOnly: true, path: '/', maxAge: 0 });
}

export function publicUser(user: UserRecord): User {
  const { passwordHash, ...rest } = user;
  void passwordHash;
  return rest;
}

export async function getCurrentUser(): Promise<User | null> {
  const jar = await cookies();
  const payload = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!payload) return null;
  try {
    const store = await getStore();
    const user = await store.getUserById(payload.uid);
    return user ? publicUser(user) : null;
  } catch {
    return null;
  }
}

export async function getCurrentAdmin(): Promise<User | null> {
  const user = await getCurrentUser();
  return user && user.role === 'admin' ? user : null;
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}
