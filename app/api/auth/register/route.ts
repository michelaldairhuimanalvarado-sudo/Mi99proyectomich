import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import { hashPassword } from '@/lib/password';
import { isValidEmail, setSessionCookie, signSession } from '@/lib/auth';

export async function POST(request: Request) {
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 });
  }

  const name = String(body?.name || '').trim();
  const email = String(body?.email || '').trim().toLowerCase();
  const password = String(body?.password || '');
  const phone = String(body?.phone || '').trim();

  if (name.length < 2) {
    return NextResponse.json({ error: 'Escribe tu nombre completo.' }, { status: 400 });
  }
  if (!isValidEmail(email)) {
    return NextResponse.json({ error: 'Ingresa un correo electrónico válido.' }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: 'La contraseña debe tener al menos 6 caracteres.' }, { status: 400 });
  }

  try {
    const store = await getStore();
    const existing = await store.findUserByEmail(email);
    if (existing) {
      return NextResponse.json({ error: 'Ya existe una cuenta con este correo.' }, { status: 409 });
    }

    const user = await store.createUser({
      email,
      passwordHash: hashPassword(password),
      name,
      phone,
      role: 'customer',
    });

    const token = await signSession({ uid: user.id, role: user.role });
    await setSessionCookie(token);

    return NextResponse.json({
      ok: true,
      user,
      redirect: '/cuenta',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado';
    return NextResponse.json({ error: `No pudimos crear tu cuenta: ${message}` }, { status: 500 });
  }
}
