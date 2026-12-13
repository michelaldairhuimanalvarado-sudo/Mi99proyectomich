import crypto from 'node:crypto';
import { cookies, headers } from 'next/headers';
import type { Role, User, UserRecord } from './types';
import { getStore } from './store';

export const SESSION_COOKIE = 'mich_luxe_session';
const MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export type SessionPayload = { uid: string; role: Role; exp: number };

function b64url(input: string | Buffer): string {
  return Buffer.from(input).toString('base64url');
}

let cachedSecret: string | null = null;

async function getSecret(): Promise<string> {
  const envSecret = process.env.AUTH_SECRET;
  if (envSecret && envSecret.length >= 16) return envSecret;
  if (cachedSecret) return cachedSecret;

  const store = await getStore();
  const settings = await store.getSettings();
  if (settings.sessionSecret) {
    cachedSecret = settings.sessionSecret;
    return settings.sessionSecret;
  }

  const generated = crypto.randomBytes(32).toString('hex');
  cachedSecret = generated;
  try {
    await store.saveSettings({ sessionSecret: generated });
  } catch {
    /* almacenamiento no disponible: se usa un secreto efímero */
  }
  return generated;
}

/** Reads a cookie from the raw request header, as a fallback to the cookie jar. */
async function readCookieHeader(name: string): Promise<string | undefined> {
  try {
    const header = (await headers()).get('cookie');
    if (!header) return undefined;
    for (const part of header.split(';')) {
      const index = part.indexOf('=');
      if (index === -1) continue;
      if (part.slice(0, index).trim() !== name) continue;
      return decodeURIComponent(part.slice(index + 1).trim());
    }
  } catch {
    /* fuera de una petición de servidor */
  }
  return undefined;
}

/** Resolves the session token from the cookie jar, falling back to the raw header. */
export async function readSessionToken(): Promise<string | undefined> {
  const jar = await cookies();
  const fromJar = jar.get(SESSION_COOKIE)?.value;
  if (fromJar) return fromJar;
  return readCookieHeader(SESSION_COOKIE);
}

/** Diagnostic helper: stable fingerprint of the active session secret. */
export async function secretFingerprint(): Promise<string> {
  const secret = await getSecret();
  return crypto.createHash('sha256').update(secret).digest('hex').slice(0, 12);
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
  const payload = await verifySession(await readSessionToken());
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
