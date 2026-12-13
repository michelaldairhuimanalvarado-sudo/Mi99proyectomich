import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import { verifyPassword } from '@/lib/password';
import { publicUser, setSessionCookie, signSession } from '@/lib/auth';

export async function POST(request: Request) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 });
  }

  const email = String(body?.email || '').trim().toLowerCase();
  const password = String(body?.password || '');

  if (!email || !password) {
    return NextResponse.json({ error: 'Ingresa tu correo y contraseña.' }, { status: 400 });
  }

  try {
    const store = await getStore();
    const user = await store.findUserByEmail(email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json({ error: 'Correo o contraseña incorrectos.' }, { status: 401 });
    }

    const token = await signSession({ uid: user.id, role: user.role });
    await setSessionCookie(token);

    return NextResponse.json({
      ok: true,
      user: publicUser(user),
      redirect: user.role === 'admin' ? '/admin' : '/cuenta',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado';
    return NextResponse.json({ error: `No pudimos iniciar sesión: ${message}` }, { status: 500 });
  }
}
