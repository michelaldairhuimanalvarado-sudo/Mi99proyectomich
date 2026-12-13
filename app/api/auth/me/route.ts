import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ user: null }, { status: 200 });
  return NextResponse.json({ user });
}

export async function PATCH(request: Request) {
  const current = await getCurrentUser();
  if (!current) {
    return NextResponse.json({ error: 'Debes iniciar sesión.' }, { status: 401 });
  }

  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 });
  }

  const name = String(body?.name || '').trim();
  if (name.length < 2) {
    return NextResponse.json({ error: 'Escribe tu nombre completo.' }, { status: 400 });
  }

  try {
    const store = await getStore();
    const updated = await store.updateUser(current.id, {
      name,
      phone: String(body?.phone || '').trim(),
      address: String(body?.address || '').trim(),
      city: String(body?.city || '').trim(),
    });
    return NextResponse.json({ ok: true, user: updated });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado';
    return NextResponse.json({ error: `No pudimos actualizar tu perfil: ${message}` }, { status: 500 });
  }
}
