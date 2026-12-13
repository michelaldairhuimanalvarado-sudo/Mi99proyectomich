import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import { getCurrentAdmin, isValidEmail } from '@/lib/auth';
import { hashPassword } from '@/lib/password';

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: 'Acceso exclusivo para administradores.' }, { status: 403 });
  const store = await getStore();
  const users = await store.listUsers();
  return NextResponse.json({ users });
}

export async function POST(request: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: 'Acceso exclusivo para administradores.' }, { status: 403 });

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 });
  }

  const name = String(body?.name || '').trim();
  const email = String(body?.email || '').trim().toLowerCase();
  const password = String(body?.password || '');

  if (name.length < 2) return NextResponse.json({ error: 'Escribe el nombre del administrador.' }, { status: 400 });
  if (!isValidEmail(email)) return NextResponse.json({ error: 'Correo electrónico no válido.' }, { status: 400 });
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
      phone: String(body?.phone || '').trim(),
      role: 'admin',
    });
    return NextResponse.json({ ok: true, user });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado';
    return NextResponse.json({ error: `No pudimos crear el administrador: ${message}` }, { status: 500 });
  }
}
