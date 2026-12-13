import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import { getCurrentAdmin } from '@/lib/auth';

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
  if (body?.name !== undefined) patch.name = String(body.name).trim();
  if (body?.slug !== undefined) patch.slug = String(body.slug).trim();
  if (body?.imageUrl !== undefined) patch.imageUrl = String(body.imageUrl).trim();
  if (body?.sortOrder !== undefined) patch.sortOrder = Math.trunc(Number(body.sortOrder) || 0);

  if (patch.name !== undefined && String(patch.name).length < 2) {
    return NextResponse.json({ error: 'El nombre de la categoría es obligatorio.' }, { status: 400 });
  }

  try {
    const store = await getStore();
    const category = await store.updateCategory(id, patch);
    return NextResponse.json({ ok: true, category });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado';
    return NextResponse.json({ error: `No pudimos actualizar la categoría: ${message}` }, { status: 500 });
  }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: 'Acceso exclusivo para administradores.' }, { status: 403 });

  const { id } = await ctx.params;
  try {
    const store = await getStore();
    await store.deleteCategory(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado';
    return NextResponse.json({ error: `No pudimos eliminar la categoría: ${message}` }, { status: 500 });
  }
}
