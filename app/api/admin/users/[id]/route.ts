import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import { getCurrentAdmin } from '@/lib/auth';
import { hashPassword } from '@/lib/password';

export async function PATCH(request: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: 'Acceso exclusivo para administradores.' }, { status: 403 });

  const { id } = await ctx.params;
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Datos inválidos.' }, { status: 400 });
  }

  const patch: Record<string, any> = {};
  if (body?.role !== undefined) {
    const role = String(body.role);
    if (role !== 'admin' && role !== 'customer') {
      return NextResponse.json({ error: 'Rol no válido.' }, { status: 400 });
    }
    if (id === admin.id && role !== 'admin') {
      return NextResponse.json({ error: 'No puedes quitarte el rol de administrador.' }, { status: 400 });
    }
    patch.role = role;
  }
  if (body?.name !== undefined) patch.name = String(body.name).trim();
  if (body?.password) {
    if (String(body.password).length < 6) {
      return NextResponse.json({ error: 'La contraseña debe tener al menos 6 caracteres.' }, { status: 400 });
    }
    patch.passwordHash = hashPassword(String(body.password));
  }

  try {
    const store = await getStore();
    const user = await store.updateUser(id, patch);
    return NextResponse.json({ ok: true, user });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado';
    return NextResponse.json({ error: `No pudimos actualizar el usuario: ${message}` }, { status: 500 });
  }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: 'Acceso exclusivo para administradores.' }, { status: 403 });

  const { id } = await ctx.params;
  if (id === admin.id) {
    return NextResponse.json({ error: 'No puedes eliminar tu propia cuenta.' }, { status: 400 });
  }

  try {
    const store = await getStore();
    const users = await store.listUsers();
    const admins = users.filter((user) => user.role === 'admin');
    const target = users.find((user) => user.id === id);
    if (target?.role === 'admin' && admins.length <= 1) {
      return NextResponse.json({ error: 'Debe existir al menos un administrador.' }, { status: 400 });
    }
    await store.updateUser(id, { role: 'customer' });
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado';
    return NextResponse.json({ error: `No pudimos actualizar el usuario: ${message}` }, { status: 500 });
  }
}
