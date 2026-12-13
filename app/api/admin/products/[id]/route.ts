import { NextResponse } from 'next/server';
import { getStore } from '@/lib/store';
import { getCurrentAdmin } from '@/lib/auth';

export function parseProductPatch(body: any) {
  const patch: Record<string, any> = {};
  if (body?.name !== undefined) patch.name = String(body.name).trim();
  if (body?.slug !== undefined) patch.slug = String(body.slug).trim();
  if (body?.description !== undefined) patch.description = String(body.description).trim();
  if (body?.price !== undefined) patch.price = Number(body.price);
  if (body?.compareAtPrice !== undefined) {
    const value = body.compareAtPrice;
    const num = value === null || value === '' ? null : Number(value);
    patch.compareAtPrice = num !== null && Number.isFinite(num) && num > 0 ? num : null;
  }
  if (body?.imageUrl !== undefined) patch.imageUrl = String(body.imageUrl).trim();
  if (body?.images !== undefined && Array.isArray(body.images)) {
    patch.images = body.images.map((value: any) => String(value));
  }
  if (body?.categoryId !== undefined) patch.categoryId = body.categoryId ? String(body.categoryId) : null;
  if (body?.stock !== undefined) patch.stock = Math.max(0, Math.trunc(Number(body.stock) || 0));
  if (body?.featured !== undefined) patch.featured = Boolean(body.featured);
  if (body?.active !== undefined) patch.active = Boolean(body.active);
  return patch;
}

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

  const patch = parseProductPatch(body);
  if (patch.price !== undefined && !(Number(patch.price) > 0)) {
    return NextResponse.json({ error: 'El precio debe ser mayor que cero.' }, { status: 400 });
  }

  try {
    const store = await getStore();
    const product = await store.updateProduct(id, patch);
    return NextResponse.json({ ok: true, product });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado';
    return NextResponse.json({ error: `No pudimos actualizar el producto: ${message}` }, { status: 500 });
  }
}

export async function DELETE(_request: Request, ctx: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: 'Acceso exclusivo para administradores.' }, { status: 403 });

  const { id } = await ctx.params;
  try {
    const store = await getStore();
    await store.deleteProduct(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Error inesperado';
    return NextResponse.json({ error: `No pudimos eliminar el producto: ${message}` }, { status: 500 });
  }
}
