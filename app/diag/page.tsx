import { cookies, headers } from 'next/headers';
import { SESSION_COOKIE, getCurrentUser, secretFingerprint, verifySession } from '@/lib/auth';
import { getStore } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function DiagPage() {
  const jar = await cookies();
  const header = await headers();
  const rawCookie = header.get('cookie') ?? '';
  const token = jar.get(SESSION_COOKIE)?.value ?? '';
  const payload = await verifySession(token || undefined);
  const current = await getCurrentUser();

  let backend = 'desconocido';
  let users = -1;
  let adminId = '';
  let storeError = '';
  try {
    const store = await getStore();
    backend = store.backend;
    const list = await store.listUsers();
    users = list.length;
    adminId = list.find((item) => item.email === 'admin@michluxe.com')?.id ?? '';
  } catch (error) {
    storeError = error instanceof Error ? error.message : String(error);
  }

  const data = {
    jarNames: jar.getAll().map((item) => item.name),
    headerHasCookie: Boolean(rawCookie),
    headerHasSession: rawCookie.includes(SESSION_COOKIE),
    tokenLength: token.length,
    payload,
    currentUser: current ? `${current.email}/${current.role}` : null,
    secretFingerprint: await secretFingerprint(),
    backend,
    users,
    adminId,
    storeError,
    nodeEnv: process.env.NODE_ENV ?? '',
    cwd: process.cwd(),
  };

  return (
    <pre id="diag" style={{ padding: 24, color: '#e8c87a', background: '#000', fontSize: 12 }}>
      {JSON.stringify(data, null, 2)}
    </pre>
  );
}
